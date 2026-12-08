import { useState } from 'react';
import { authApi } from '../api/auth.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PageHeader } from '../components/layout/PageHeader.jsx';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  Select,
  Tabs
} from '../components/ui/index.js';

export default function ProfilePage() {
  const { user, setUser, signOut } = useAuth();
  const { preference, setTheme } = useTheme();
  const { toast } = useToast();

  const [tab, setTab] = useState('profile');
  const [name, setName] = useState(user?.name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [prefs, setPrefs] = useState(
    user?.notificationPrefs || { email: true, inApp: true, digest: false }
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function saveProfile(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await authApi.updateProfile({ name, department, phone });
      setUser(res.user);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function savePrefs() {
    setBusy(true);
    try {
      const res = await authApi.updateProfile({ notificationPrefs: prefs });
      setUser(res.user);
      toast.success('Notification preferences saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Password updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleResendVerify() {
    try {
      const res = await authApi.resendVerification();
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await authApi.deleteAccount();
      toast.info('Your account has been deleted.');
      await signOut();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setDeleteOpen(false);
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        eyebrow="ACCOUNT"
        title="Profile & Settings"
        description="Manage your campus details, security, notifications, and theme."
      />

      <Card compact>
        <div className="row-between row-wrap">
          <div className="row-md">
            <Avatar name={user?.name} src={user?.avatarUrl} size="lg" />
            <div className="stack-xs">
              <div className="row-sm">
                <strong>{user?.name}</strong>
                <Badge variant="primary">{user?.role || 'user'}</Badge>
                <Badge variant={user?.emailVerified ? 'success' : 'warning'}>
                  {user?.emailVerified ? 'Verified' : 'Unverified'}
                </Badge>
              </div>
              <span className="text-sm text-muted">{user?.email}</span>
            </div>
          </div>
          {!user?.emailVerified && (
            <Button variant="secondary" size="sm" onClick={handleResendVerify}>
              Resend verification
            </Button>
          )}
        </div>
      </Card>

      <Tabs
        tabs={[
          { key: 'profile', label: 'Profile' },
          { key: 'security', label: 'Security' },
          { key: 'notifications', label: 'Notifications' },
          { key: 'appearance', label: 'Appearance' }
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'profile' && (
        <Card>
          <form className="stack-md" onSubmit={saveProfile} style={{ maxWidth: 480 }}>
            <Input label="Full name" value={name} onChange={e => setName(e.target.value)} required />
            <Input
              label="Department / Year"
              placeholder="e.g. CSE · 3rd Year"
              value={department}
              onChange={e => setDepartment(e.target.value)}
            />
            <Input
              label="Phone (optional, private)"
              placeholder="Only shared after an approved claim"
              value={phone}
              onChange={e => setPhone(e.target.value)}
            />
            <Button type="submit" loading={busy}>
              Save profile
            </Button>
          </form>
        </Card>
      )}

      {tab === 'security' && (
        <div className="stack-md">
          <Card>
            <form className="stack-md" onSubmit={savePassword} style={{ maxWidth: 480 }}>
              <h3>Change password</h3>
              <Input
                label="Current password"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                label="New password"
                type="password"
                placeholder="8+ chars, upper, lower & number"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
              <Button type="submit" loading={busy}>
                Update password
              </Button>
            </form>
          </Card>

          <Card>
            <div className="stack-sm">
              <h3>Delete account</h3>
              <p className="text-sm text-muted">
                Closes your open reports and anonymizes your account details.
              </p>
              <div>
                <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                  Delete my account
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'notifications' && (
        <Card>
          <div className="stack-md" style={{ maxWidth: 480 }}>
            <h3>Notification preferences</h3>
            <label className="row-sm">
              <input
                type="checkbox"
                checked={prefs.inApp}
                onChange={e => setPrefs(p => ({ ...p, inApp: e.target.checked }))}
              />
              <span className="text-sm">In-app real-time alerts</span>
            </label>
            <label className="row-sm">
              <input
                type="checkbox"
                checked={prefs.email}
                onChange={e => setPrefs(p => ({ ...p, email: e.target.checked }))}
              />
              <span className="text-sm">Email alerts for strong matches and claims</span>
            </label>
            <label className="row-sm">
              <input
                type="checkbox"
                checked={prefs.digest}
                onChange={e => setPrefs(p => ({ ...p, digest: e.target.checked }))}
              />
              <span className="text-sm">Daily summary digest email</span>
            </label>
            <div>
              <Button onClick={savePrefs} loading={busy}>
                Save preferences
              </Button>
            </div>
          </div>
        </Card>
      )}

      {tab === 'appearance' && (
        <Card>
          <div className="stack-md" style={{ maxWidth: 420 }}>
            <h3>Theme</h3>
            <Select
              label="Color theme"
              value={preference}
              onChange={e => setTheme(e.target.value)}
              options={[
                { value: 'system', label: 'System default' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' }
              ]}
            />
          </div>
        </Card>
      )}

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={busy} onClick={confirmDelete}>
              Confirm delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          This action cannot be undone. Your open reports will be closed and your profile will be
          anonymized.
        </p>
      </Modal>
    </div>
  );
}
