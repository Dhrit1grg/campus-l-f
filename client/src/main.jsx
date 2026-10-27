import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './phase2.css';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ItemsProvider } from './context/ItemsContext.jsx';
import AuthScreen from './components/AuthScreen.jsx';
import Dashboard from './components/Dashboard.jsx';

function Root() {
  const { user, loading } = useAuth();
  if (loading) return <div className="startup-screen">Findly is starting…</div>;
  return user ? <ItemsProvider><Dashboard /></ItemsProvider> : <AuthScreen />;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><AuthProvider><Root /></AuthProvider></React.StrictMode>);
