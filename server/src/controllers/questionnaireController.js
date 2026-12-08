const DonorQuestionnaire = require('../models/DonorQuestionnaire');
const BloodRequest = require('../models/BloodRequest');
const DonorResponse = require('../models/DonorResponse');
const DonationEvent = require('../models/DonationEvent');
const { assertRequestAccess, assertOrganizationAccess, donorVisibleRequestStatuses } = require('../services/organizationService');
const { logAction } = require('../services/auditService');

/**
 * @route   POST /api/questionnaires
 * @desc    Donor submits pre-donation health screening questionnaire
 * @access  Private (Donor)
 */
const submitQuestionnaire = async (req, res, next) => {
  try {
    const {
      bloodRequestId,
      donationEventId,
      recentIllness = {},
      recentMedications = {},
      recentTravel = {},
      weightKg,
      bloodPressureSystolic,
      bloodPressureDiastolic,
      hemoglobinSelfReport,
      lastMealHoursAgo,
      alcoholLast24h = false,
      tattooPiercingLast6m = false,
      pregnantOrRecentBirth = false,
      consentToScreening,
    } = req.body;

    if (consentToScreening !== true) {
      return res.status(400).json({
        success: false,
        message: 'You must confirm and consent to the health declaration questionnaire.',
      });
    }

    if (!bloodRequestId && !donationEventId) {
      return res.status(400).json({ success: false, message: 'Select an accepted request or donation appointment.' });
    }
    if (bloodRequestId) {
      const [request, response] = await Promise.all([
        BloodRequest.exists({ _id: bloodRequestId, status: { $in: donorVisibleRequestStatuses }, requiredBy: { $gt: new Date() } }),
        DonorResponse.exists({ bloodRequest: bloodRequestId, donor: req.user.id, responseStatus: 'accepted' }),
      ]);
      if (!request || !response) {
        return res.status(403).json({ success: false, message: 'Accept an active donation request before submitting its questionnaire.' });
      }
    }
    if (donationEventId && !(await DonationEvent.exists({ _id: donationEventId, donorId: req.user.id }))) {
      return res.status(404).json({ success: false, message: 'Donation event not found.' });
    }

    const questionnaire = await DonorQuestionnaire.create({
      donorId: req.user.id,
      bloodRequestId: bloodRequestId || null,
      donationEventId: donationEventId || null,
      recentIllness,
      recentMedications,
      recentTravel,
      weightKg: weightKg ? Number(weightKg) : null,
      bloodPressureSystolic: bloodPressureSystolic ? Number(bloodPressureSystolic) : null,
      bloodPressureDiastolic: bloodPressureDiastolic ? Number(bloodPressureDiastolic) : null,
      hemoglobinSelfReport: hemoglobinSelfReport ? Number(hemoglobinSelfReport) : null,
      lastMealHoursAgo: lastMealHoursAgo == null ? null : Number(lastMealHoursAgo),
      alcoholLast24h: Boolean(alcoholLast24h),
      tattooPiercingLast6m: Boolean(tattooPiercingLast6m),
      pregnantOrRecentBirth: Boolean(pregnantOrRecentBirth),
      consentToScreening: true,
      screeningResult: 'pending',
    });

    return res.status(201).json({
      success: true,
      message: 'Your questionnaire was submitted for hospital staff review.',
      screeningResult: 'pending',
      flaggedReasons: [],
      questionnaire,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/questionnaires/me
 * @desc    Get donor's own previous screening questionnaires
 * @access  Private (Donor)
 */
const getMyQuestionnaires = async (req, res, next) => {
  try {
    const records = await DonorQuestionnaire.find({ donorId: req.user.id })
      .populate('bloodRequestId', 'hospital bloodGroup urgency')
      .sort({ submittedAt: -1 });

    return res.status(200).json({
      success: true,
      count: records.length,
      questionnaires: records,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/questionnaires/request/:requestId
 * @desc    Hospital staff retrieves submitted questionnaires for a blood request
 * @access  Private (Hospital Staff, Admin)
 */
const getQuestionnaireByRequest = async (req, res, next) => {
  try {
    const bloodRequest = await BloodRequest.findById(req.params.requestId);
    if (!bloodRequest) return res.status(404).json({ success: false, message: 'Blood request not found.' });
    assertRequestAccess(req.user, bloodRequest);
    const questionnaires = await DonorQuestionnaire.find({
      bloodRequestId: req.params.requestId,
    })
      .populate('donorId', 'name email phone')
      .sort({ submittedAt: -1 });

    return res.status(200).json({
      success: true,
      questionnaires,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/questionnaires/:id/review
 * @desc    Medical staff reviews and approves or defers a flagged questionnaire
 * @access  Private (Hospital Staff, Admin)
 */
const reviewQuestionnaire = async (req, res, next) => {
  try {
    const { decision, notes } = req.body; // 'passed' | 'deferred'

    if (!['passed', 'deferred'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be 'passed' or 'deferred'.",
      });
    }

    const questionnaire = await DonorQuestionnaire.findById(req.params.id);
    if (!questionnaire) {
      return res.status(404).json({
        success: false,
        message: 'Questionnaire not found',
      });
    }

    if (questionnaire.bloodRequestId) {
      const bloodRequest = await BloodRequest.findById(questionnaire.bloodRequestId);
      if (!bloodRequest) return res.status(404).json({ success: false, message: 'Blood request not found.' });
      assertRequestAccess(req.user, bloodRequest);
    } else {
      const donation = questionnaire.donationEventId && await DonationEvent.findById(questionnaire.donationEventId);
      assertOrganizationAccess(req.user, donation?.organizationId, 'review this questionnaire');
    }
    questionnaire.screeningResult = decision;
    questionnaire.reviewedByStaff = req.user.id;
    questionnaire.reviewedAt = new Date();
    if (notes) {
      questionnaire.flaggedReasons.push(`Staff Review: ${notes}`);
    }
    await questionnaire.save();

    await logAction({
      actorId: req.user.id,
      action: 'REVIEW_QUESTIONNAIRE',
      recordModel: 'User',
      recordId: questionnaire.donorId,
      details: { decision, notes, questionnaireId: questionnaire._id },
      req,
    });

    return res.status(200).json({
      success: true,
      message: `Questionnaire marked as ${decision}`,
      questionnaire,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitQuestionnaire,
  getMyQuestionnaires,
  getQuestionnaireByRequest,
  reviewQuestionnaire,
};

