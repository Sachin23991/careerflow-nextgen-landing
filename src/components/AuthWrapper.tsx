// src/components/AuthWrapper.tsx
import { useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../firebaseAuth';
import { Navigate, useLocation } from 'react-router-dom';

interface AuthWrapperProps {
  children: (user: User) => React.ReactElement;
}

export const AuthWrapper = ({ children }: AuthWrapperProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-foreground"></div>
      </div>
    );
  }

  if (user) {
    // If user is authenticated, render the children components
    // and pass the user object as a prop
    return children(user);
  }

  return <Navigate to="/login" replace state={{ from: pathname + search }} />;
};
