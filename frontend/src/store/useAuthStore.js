import { create } from 'zustand';
import api from '../services/api';

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token'),
  loading: true,
  error: null,

  initialize: async () => {
    const token = get().token;
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      try {
        const response = await api.get('/users/me');
        set({ user: response.data, loading: false });
      } catch (error) {
        localStorage.removeItem('token');
        delete api.defaults.headers.common['Authorization'];
        set({ user: null, token: null, loading: false });
      }
    } else {
      set({ loading: false });
    }
  },

  login: async (email, password) => {
    try {
      set({ error: null, loading: true });
      const response = await api.post('/users/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      set({ token, user, loading: false });
      return { success: true };
    } catch (error) {
      set({ 
        error: error.response?.data?.message || 'Login failed', 
        loading: false 
      });
      return { success: false, error: error.response?.data?.message };
    }
  },

  register: async (username, email, password, timezone) => {
    try {
      set({ error: null, loading: true });
      const response = await api.post('/users/register', { 
        username, 
        email, 
        password,
        timezone 
      });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      set({ token, user, loading: false });
      return { success: true };
    } catch (error) {
      set({ 
        error: error.response?.data?.message || 'Registration failed', 
        loading: false 
      });
      return { success: false, error: error.response?.data?.message };
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
    set({ user: null, token: null });
  },

  updateTimezone: async (timezone) => {
    try {
      set({ error: null });
      const response = await api.put('/users/timezone', { timezone });
      
      set((state) => ({
        user: {
          ...state.user,
          timezone
        }
      }));
      
      return { success: true, message: response.data.message };
    } catch (error) {
      set({ error: error.response?.data?.message || 'Failed to update timezone' });
      return { 
        success: false, 
        error: error.response?.data?.message 
      };
    }
  },

  clearError: () => set({ error: null })
}));

export default useAuthStore;
