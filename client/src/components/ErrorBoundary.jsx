import { Component } from 'react';
import { Button, Card } from './ui/index.js';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Something unexpected happened.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: 'var(--space-4)'
          }}
        >
          <Card style={{ maxWidth: 460, width: '100%' }}>
            <div className="stack-md">
              <h2>Something went wrong</h2>
              <p className="text-sm text-muted">{this.state.message}</p>
              <Button onClick={() => window.location.reload()}>Reload page</Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
