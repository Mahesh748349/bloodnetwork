import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { requestService } from '../services/requestService';
import { useAuth } from '../context/AuthContext';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const fieldClass = 'mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm';

export function CreateRequestPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const requiredBy = new Date(data.requiredBy);
      if (!(requiredBy > new Date())) {
        setError('Choose a deadline in the future.');
        return;
      }
      const { bloodRequest } = await requestService.createRequest({
        patientName: data.caseReference,
        bloodGroup: data.bloodGroup,
        unitsRequested: Number(data.unitsRequested),
        urgency: data.urgency,
        requiredBy: requiredBy.toISOString(),
        description: data.description,
      });
      navigate(`/requests/${bloodRequest._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit the request.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-8">
      <Link to="/requester" className="text-sm font-semibold text-rose-700">Back to My Requests</Link>
      <h1 className="text-2xl font-extrabold text-slate-900">Submit a blood request</h1>
      <p className="text-sm text-slate-600">
        {user.organization?.name || 'Your hospital'} blood bank receives this request in its review queue. Staff check stock and decide whether to publish it for donor outreach.
      </p>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">{error}</p>}
      <form className="space-y-4 rounded-xl border bg-white p-5" onSubmit={submit}>
        <label className="block text-sm font-medium">Internal case reference
          <input name="caseReference" className={fieldClass} placeholder="e.g. CASE-1043" maxLength={100} required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-medium">Blood group
            <select name="bloodGroup" className={fieldClass} defaultValue="O+">
              {bloodGroups.map((group) => <option key={group}>{group}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Whole blood units
            <input name="unitsRequested" type="number" min="1" max="50" defaultValue="1" className={fieldClass} required />
          </label>
          <label className="text-sm font-medium">Urgency
            <select name="urgency" className={fieldClass} defaultValue="medium">
              <option value="low">Standard</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
            </select>
          </label>
          <label className="text-sm font-medium">Required by
            <input name="requiredBy" type="datetime-local" className={fieldClass} required />
          </label>
        </div>
        <label className="block text-sm font-medium">Note for blood bank staff
          <textarea name="description" className={fieldClass} rows={3} maxLength={1000} />
        </label>
        <button disabled={saving} className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {saving ? 'Submitting…' : 'Submit to blood bank'}
        </button>
      </form>
    </div>
  );
}
