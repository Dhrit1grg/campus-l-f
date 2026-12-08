import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  FileDropzone,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Stepper,
  Tabs,
  Tooltip
} from '../components/ui/index.js';

export default function DevUiPage() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [text, setText] = useState('');

  return (
    <div className="container-max stack-lg" style={{ padding: 'var(--space-6)' }}>
      <div className="row-between row-wrap">
        <div>
          <h1>Findly Design System</h1>
          <p className="text-muted">Hidden style guide (/dev/ui) — {resolvedTheme} mode</p>
        </div>
        <Button variant="secondary" onClick={toggleTheme}>
          {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          Toggle {resolvedTheme === 'dark' ? 'Light' : 'Dark'}
        </Button>
      </div>

      <Card>
        <div className="stack-md">
          <h3>Buttons</h3>
          <div className="row-sm row-wrap">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button loading>Loading</Button>
            <Button disabled>Disabled</Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="stack-md">
          <h3>Badges & Avatars</h3>
          <div className="row-sm row-wrap">
            <Badge variant="lost">Lost</Badge>
            <Badge variant="found">Found</Badge>
            <Badge variant="primary">78% Match</Badge>
            <Badge variant="success">Returned</Badge>
            <Badge variant="warning">Pending</Badge>
            <Badge variant="danger">Flagged</Badge>
            <Badge variant="info">Info</Badge>
            <Avatar name="Demo Student" size="sm" />
            <Avatar name="Riya" size="md" />
            <Avatar name="Kabir" size="lg" />
          </div>
        </div>
      </Card>

      <Card>
        <div className="stack-md">
          <h3>Form Controls</h3>
          <Input
            label="Item title"
            placeholder="e.g. Black HP laptop backpack"
            maxLength={70}
            value={text}
            onChange={e => setText(e.target.value)}
            hint="Keep it short and recognizable."
          />
          <Select
            label="Campus zone"
            placeholder="Choose a zone"
            options={['Library', 'Cafeteria', 'Academic Block']}
          />
          <FileDropzone onFiles={files => toast.info(`Selected ${files[0]?.name}`)} />
        </div>
      </Card>

      <Card>
        <div className="stack-md">
          <h3>Navigation, Stepper & Feedback</h3>
          <Stepper steps={['Lost / Found', 'What', 'Where & When', 'Photos']} current={1} />
          <Tabs
            tabs={[
              { key: 'all', label: 'All reports' },
              { key: 'lost', label: 'Lost' },
              { key: 'found', label: 'Found' }
            ]}
            activeKey={tab}
            onChange={setTab}
          />
          <div className="row-sm row-wrap">
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              Open Drawer
            </Button>
            <Button variant="secondary" onClick={() => toast.success('Report published!')}>
              Show Toast
            </Button>
            <Tooltip content="Weighted across 5 clues">
              <Button variant="ghost">Hover Tooltip</Button>
            </Tooltip>
          </div>
          <Skeleton height={20} width="60%" />
          <Pagination page={page} totalPages={4} onPageChange={setPage} />
        </div>
      </Card>

      <EmptyState
        title="Nothing here yet"
        description="Be the first to report an item in this zone."
        action={<Button>Report an item</Button>}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Confirm action"
        footer={<Button onClick={() => setModalOpen(false)}>Done</Button>}
      >
        <p className="text-muted">Accessible modal dialog with Escape & backdrop close.</p>
      </Modal>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Details drawer">
        <p className="text-muted">Responsive drawer panel.</p>
      </Drawer>
    </div>
  );
}
