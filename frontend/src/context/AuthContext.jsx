import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, isFirebaseClientConfigured } from '../services/firebase';
import api, { AUTH_TOKEN_KEY } from '../services/api';
import { ROLES } from '../constants';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (!token) {
      setProfile(null);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      setProfile(res.data.data);
      return res.data.data;
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        setProfile(null);
      }
      return null;
    }
  }, []);

  useEffect(() => {
    refreshProfile().finally(() => setLoading(false));
  }, [refreshProfile]);

  /**
   * MongoDB Email & Password Sign-In
   */
  const loginWithEmail = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, ...rest } = res.data.data;
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setProfile(rest);
    return rest;
  };

  /**
   * MongoDB Email & Password Registration
   */
  const registerWithEmail = async ({ email, password, fullName, phone, avatarUrl }) => {
    const res = await api.post('/auth/register', {
      email,
      password,
      fullName,
      phone,
      avatarUrl,
    });
    const { token, ...rest } = res.data.data;
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setProfile(rest);
    return rest;
  };

  /**
   * Firebase Google Sign-In ONLY -> Exchanges Google token for SOLVENN MongoDB JWT
   */
  const loginWithGoogle = async () => {
    if (!auth || !googleProvider) {
      throw new Error('Google Sign-In is not configured in frontend/.env.');
    }
    const cred = await signInWithPopup(auth, googleProvider);
    const idToken = await cred.user.getIdToken();
    const res = await api.post(
      '/auth/google',
      { idToken },
      { headers: { Authorization: `Bearer ${idToken}` } }
    );
    const { token, ...rest } = res.data.data;
    localStorage.setItem(AUTH_TOKEN_KEY, token);
    setProfile(rest);
    return rest;
  };

  const logout = async () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setProfile(null);
    if (auth?.currentUser) {
      await signOut(auth).catch(() => {});
    }
  };

  const user = profile?.user || null;

  const hasPermission = useCallback(
    (perm) => {
      if (!user) return false;
      if (user.role === ROLES.SUPER_ADMIN) return true;
      if (user.role === ROLES.ADMIN) {
        return Array.isArray(user.permissions) && user.permissions.includes(perm);
      }
      return false;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        profile,
        user,
        loading,
        isFirebaseClientConfigured,
        hasApprovedEnrollment: Boolean(profile?.hasApprovedEnrollment),
        applications: profile?.applications || [],
        enrollments: profile?.enrollments || [],
        unreadNotifications: profile?.unreadNotifications || 0,
        hasPermission,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
