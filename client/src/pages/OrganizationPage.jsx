import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { organizationService } from '../services/organizationService';

const fieldClass = 'mt-1 block w-full rounded-lg border border-slate-300 p-2 text-sm';
const buttonClass = 'rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60';

export function OrganizationPage() {
  const { user, refreshProfile } = useAuth();
  const [members, setMembers] = useState([]);
  const [invitationLink, setInvitationLink] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const active = user.organization?.status === 'active';
  const managesTeam = active && user.role === 'hospital_admin';

  useEffect(() => {
    if (!managesTeam) return;
    organizationService.listMembers()
      .then(({ members: team }) => setMembers(team))
      .catch((err) => setError(err.response?.data?.message || 'Could not load the hospital team.'));
  }, [managesTeam]);

  async function apply(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const { message } = await organizationService.createOrganization({
        name: data.name,
        organizationType: data.type,
        registrationIdentifier: data.registrationId,
        address: { formattedAddress: data.address },
        contactInformation: { email: data.email, phone: data.phone },
        coordinates: [Number(data.longitude), Number(data.latitude)],
      });
      await refreshProfile();
      setNotice(message);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit the application.');
    } finally {
      setSaving(false);
    }
  }

  async function invite(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setInvitationLink('');
    try {
      const { invitation } = await organizationService.inviteMember(Object.fromEntries(new FormData(event.currentTarget)));
      const url = new URL('/register', window.location.origin);
      url.searchParams.set('invitation', invitation);
      setInvitationLink(url.href);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create the invitation.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-extrabold text-slate-900">{user.organization?.name || 'Organization access'}</h1>
      {error && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-rose-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800">{notice}</p>}

      {!user.organizationId && <form onSubmit={apply} className="space-y-4 rounded-xl border bg-white p-5">
        <p className="text-sm text-slate-600">Apply to join LifeFlow as a hospital, clinic, or blood bank. Once approved, you can invite the people who will submit requests and run your blood bank queue.</p>
        <label className="block text-sm font-medium">Legal organization name<input name="name" className={fieldClass} required /></label>
        <label className="block text-sm font-medium">Organization type<select name="type" className={fieldClass}><option value="hospital">Hospital</option><option value="blood_bank">Blood bank</option><option value="clinic">Clinic</option></select></label>
        <label className="block text-sm font-medium">Registration or licence ID<input name="registrationId" className={fieldClass} required /></label>
        <label className="block text-sm font-medium">Collection site address<input name="address" className={fieldClass} required /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-medium">Latitude<input name="latitude" type="number" min="-90" max="90" step="any" className={fieldClass} required /></label>
          <label className="text-sm font-medium">Longitude<input name="longitude" type="number" min="-180" max="180" step="any" className={fieldClass} required /></label>
          <label className="text-sm font-medium">Work email<input name="email" type="email" className={fieldClass} required /></label>
          <label className="text-sm font-medium">Work phone<input name="phone" type="tel" className={fieldClass} required /></label>
        </div>
        <button disabled={saving} className={buttonClass}>Submit organization application</button>
      </form>}

      {user.organizationId && !active && <section className="space-y-3 rounded-xl border bg-white p-5">
        <h2 className="font-bold">{user.organization?.status === 'pending_approval' ? 'Application awaiting platform approval' : 'Organization access is unavailable'}</h2>
        <p className="text-sm text-slate-600">An approved organization can use requests, inventory, and team invitations.</p>
        <button type="button" className={buttonClass} onClick={refreshProfile}>Refresh approval status</button>
      </section>}

      {managesTeam && <>
        <div className="flex flex-wrap gap-4 text-sm font-bold text-rose-700">
          <Link to="/requester">View request activity</Link><Link to="/inventory">Manage inventory</Link><Link to="/camps">Manage camps</Link>
        </div>
        <form onSubmit={invite} className="space-y-4 rounded-xl border bg-white p-5">
          <h2 className="font-bold">Invite a team member</h2>
          <label className="block text-sm font-medium">Work email<input name="email" type="email" className={fieldClass} required /></label>
          <label className="block text-sm font-medium">Role<select name="role" className={fieldClass}><option value="requester">Requester · submits and tracks internal requests</option><option value="hospital_staff">Hospital Staff · reviews, fulfils, and coordinates requests</option></select></label>
          <button disabled={saving} className={buttonClass}>Create invitation link</button>
          {invitationLink && <label className="block text-sm font-medium">Share this link with the invited colleague. It expires in 48 hours.
            <input className={fieldClass} readOnly value={invitationLink} onFocus={(event) => event.target.select()} />
          </label>}
        </form>
        <section className="space-y-3 rounded-xl border bg-white p-5">
          <h2 className="font-bold">Hospital team</h2>
          <ul className="divide-y">{members.map((member) => <li key={member._id} className="py-2 text-sm">
            <strong>{member.name}</strong> · {member.email} · {member.role.replaceAll('_', ' ')} · {member.status}
          </li>)}</ul>
        </section>
      </>}
      {active && !managesTeam && <Link className={buttonClass} to="/requester">Open your dashboard</Link>}
    </div>
  );
}
