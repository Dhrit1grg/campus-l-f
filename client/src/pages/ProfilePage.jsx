import { useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import {
  Camera,
  Check,
  LogOut,
  Monitor,
  Moon,
  Sun,
  Trash2
} from 'lucide-react';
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
  Tabs
} from '../components/ui/index.js';

function SwitchRow({ title, description, checked, onChange }) {
  return (
    <div
      className="row-between"
      style={{
        padding: 'var(--space-4) 0',
        borderBottom: '1px solid var(--border)',
        gap: 'var(--space-4)'
      }}
    >
      <div className="stack-xs">
        <strong className="text-sm">{title}</strong>
        <span className="text-xs text-muted">{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        style={{
          width: 44,
          height: 24,
          borderRadius: 999,
          border: 'none',
          padding: 2,
          background: checked ? 'var(--ink)' : 'var(--border-strong)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          transition: 'background 150ms ease',
          flexShrink: 0
        }}
      >
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: 999,
            background: 'var(--surface)'
          }}
        />
      </button>
    </div>
  );
}

export default function ProfilePage() {
  const { user, setUser, signOut } = useAuth();
  const { preference, setTheme } = useTheme();
  const { toast } = useToast();
  const fileInputRef = useRef(null);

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
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setDepartment(user.department || '');
    setPhone(user.phone || '');
    setPrefs(user.notificationPrefs || { email: true, inApp: true, digest: false });
  }, [user]);

  async function handleAvatarFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      const res = await authApi.uploadAvatar(fd);
      setUser(res.user);
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAvatarBusy(false);
      e.target.value = '';
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    try {
      const res = await authApi.updateProfile({ avatarUrl: '' });
      setUser(res.user);
      toast.info('Profile photo removed.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAvatarBusy(false);
    }
  }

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

  async function signOutAllDevices() {
    setBusy(true);
    try {
      await authApi.logoutAll();
      toast.success('Signed out of all devices.');
      await signOut();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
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

  const joined = user?.createdAt ? format(new Date(user.createdAt), 'MMM yyyy') : 'Campus member';

  return (
    <div className="stack-lg" style={{ width: '100%', maxWidth: 860, margin: '0 auto' }}>
      <PageHeader
        eyebrow="ACCOUNT"
        title="Profile & Settings"
        description="Manage your photo, contact info, security, and appearance."
      />

      {/* Top Identity Card */}
      <Card>
        <div className="row-between row-wrap">
          <div className="row-md">
            <div style={{ position: 'relative' }}>
              <Avatar name={user?.name} src={user?.avatarUrl} size="lg" />
              <button
                type="button"
                aria-label="Upload profile photo"
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarBusy}
                style={{
                  position: 'absolute',
                  right: -4,
                  bottom: -4,
                  width: 26,
                  height: 26,
                  borderRadius: 999,
                  border: '2px solid var(--surface)',
                  background: 'var(--brand)',
                  color: '#1C1B18',
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                <Camera size={13} strokeWidth={2} />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={handleAvatarFile}
              />
            </div>

            <div className="stack-xs">
              <div className="row-sm row-wrap">
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
                  {user?.name}
                </strong>
                <Badge variant="neutral">{user?.role || 'user'}</Badge>
              </div>
              <span className="text-sm text-muted">
                {user?.email} · Joined {joined}
              </span>
            </div>
          </div>

          <div className="row-xs">
            <Button
              variant="secondary"
              size="sm"
              loading={avatarBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera size={15} strokeWidth={1.75} /> Upload photo
            </Button>
            {user?.avatarUrl && (
              <Button variant="ghost" size="sm" onClick={removeAvatar}>
                <Trash2 size={15} strokeWidth={1.75} /> Remove
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Clean Horizontal Tabs */}
      <Tabs
        tabs={[
          { key: 'profile', label: 'Personal details' },
          { key: 'security', label: 'Security' },
          { key: 'notifications', label: 'Notifications' },
          { key: 'appearance', label: 'Appearance' }
        ]}
        activeKey={tab}
        onChange={setTab}
      />

      {tab === 'profile' && (
        <Card>
          <form className="stack-lg" onSubmit={saveProfile}>
            <div className="stack-xs">
              <h3>Personal information</h3>
              <p className="text-sm text-muted">
                Your phone number is private and only used when coordinating an approved handover.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gap: 'var(--space-4)',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))'
              }}
            >
              <Input
                label="Full name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
              <Input
                label="Campus email"
                value={user?.email || ''}
                disabled
                hint="Email cannot be changed here"
              />
              <Input
                label="Department & year"
                placeholder="e.g. Computer Science · 3rd Year"
                value={department}
                onChange={e => setDepartment(e.target.value)}
              />
              <Input
                label="Phone number (private)"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={e => setPhone(e.target.value)}
              />
            </div>

            <div className="row-between row-wrap">
              <span className="text-xs text-subtle">Changes apply immediately across Findly.</span>
              <Button type="submit" loading={busy}>
                Save changes
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'security' && (
        <div className="stack-md">
          <Card>
            <form className="stack-md" onSubmit={savePassword} style={{ maxWidth: 440 }}>
              <div className="stack-xs">
                <h3>Change password</h3>
                <p className="text-sm text-muted">
                  Use 8+ characters with uppercase, lowercase, and a number.
                </p>
              </div>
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
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                minLength={8}
                required
              />
              <div>
                <Button type="submit" loading={busy}>
                  Update password
                </Button>
              </div>
            </form>
          </Card>

          <Card>
            <div className="row-between row-wrap">
              <div className="stack-xs">
                <h3>Active sessions</h3>
                <p className="text-sm text-muted">
                  Revoke refresh tokens across all browsers and mobile devices you signed in on.
                </p>
              </div>
              <Button
                variant="secondary"
                icon={<LogOut size={16} />}
                loading={busy}
                onClick={signOutAllDevices}
              >
                Sign out all devices
              </Button>
            </div>
          </Card>

          <Card style={{ background: 'var(--danger-tint)', borderColor: 'var(--danger)' }}>
            <div className="row-between row-wrap">
              <div className="stack-xs">
                <h3 style={{ color: 'var(--danger)' }}>Delete account</h3>
                <p className="text-sm text-muted">
                  Closes your open reports and permanently anonymizes your profile.
                </p>
              </div>
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                Delete account
              </Button>
            </div>
          </Card>
        </div>
      )}

      {tab === 'notifications' && (
        <Card>
          <div className="stack-md">
            <div className="stack-xs">
              <h3>Notification preferences</h3>
              <p className="text-sm text-muted">
                Control how Findly notifies you about new matches and claim activity.
              </p>
            </div>
            <div>
              <SwitchRow
                title="In-app real-time alerts"
                description="Instant bell badge and toast notifications while signed in."
                checked={prefs.inApp}
                onChange={val => setPrefs(p => ({ ...p, inApp: val }))}
              />
              <SwitchRow
                title="Email alerts"
                description="Receive emails when a strong match or claim update arrives."
                checked={prefs.email}
                onChange={val => setPrefs(p => ({ ...p, email: val }))}
              />
              <SwitchRow
                title="Daily digest email"
                description="One summary email of active matches at the end of the day."
                checked={prefs.digest}
                onChange={val => setPrefs(p => ({ ...p, digest: val }))}
              />
            </div>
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
          <div className="stack-md">
            <div className="stack-xs">
              <h3>Theme</h3>
              <p className="text-sm text-muted">
                Choose Light, Dark, or match your device automatically.
              </p>
            </div>
            <div className="grid-responsive">
              {[
                {
                  key: 'light',
                  label: 'Light',
                  desc: 'Warm paper',
                  icon: Sun,
                  bg: '#FAF8F4',
                  fg: '#1C1B18'
                },
                {
                  key: 'dark',
                  label: 'Dark',
                  desc: 'Warm charcoal',
                  icon: Moon,
                  bg: '#12110E',
                  fg: '#F3F0E9'
                },
                {
                  key: 'system',
                  label: 'System',
                  desc: 'Device default',
                  icon: Monitor,
                  bg: 'var(--surface-2)',
                  fg: 'var(--text)'
                }
              ].map(opt => {
                const active = preference === opt.key;
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setTheme(opt.key)}
                    style={{
                      textAlign: 'left',
                      padding: 'var(--space-4)',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${active ? 'var(--brand)' : 'var(--border)'}`,
                      background: 'var(--surface)'
                    }}
                  >
                    <div className="stack-sm">
                      <div
                        style={{
                          height: 60,
                          borderRadius: 8,
                          background: opt.bg,
                          color: opt.fg,
                          border: '1px solid var(--border)',
                          display: 'grid',
                          placeItems: 'center'
                        }}
                      >
                        <Icon size={22} strokeWidth={1.75} />
                      </div>
                      <div className="row-between">
                        <div>
                          <strong className="text-sm">{opt.label}</strong>
                          <div className="text-xs text-muted">{opt.desc}</div>
                        </div>
                        {active && <Check size={16} color="var(--focus)" strokeWidth={2.5} />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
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
