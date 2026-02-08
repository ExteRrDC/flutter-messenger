import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { getUsers, saveUsers, getCurrentUser, setCurrentUser, generateId, generateFlutterId, generateHandle } from '../store';

interface AuthContextType {
  user: User | null;
  users: User[];
  login: (flutterId: string, password: string) => boolean;
  register: (username: string, password: string, phone: string) => User | null;
  logout: () => void;
  updateUsers: () => void;
  deleteUser: (userId: string) => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getCurrentUser);
  const [users, setUsers] = useState<User[]>(getUsers);

  const updateUsers = () => {
    setUsers(getUsers());
  };

  useEffect(() => {
    // Update online status periodically
    const interval = setInterval(() => {
      updateUsers();
      if (user) {
        const allUsers = getUsers();
        const currentIndex = allUsers.findIndex(u => u.id === user.id);
        if (currentIndex >= 0) {
          allUsers[currentIndex].online = true;
          allUsers[currentIndex].lastSeen = Date.now();
          saveUsers(allUsers);
        }
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [user]);

  const login = (flutterId: string, password: string): boolean => {
    const allUsers = getUsers();
    const found = allUsers.find(u => u.flutterId === flutterId && u.password === password);
    if (found) {
      found.online = true;
      found.lastSeen = Date.now();
      saveUsers(allUsers);
      setUser(found);
      setCurrentUser(found);
      return true;
    }
    return false;
  };

  const register = (username: string, password: string, phone: string): User | null => {
    const allUsers = getUsers();
    const isFirstUser = allUsers.length === 0;
    
    const newUser: User = {
      id: generateId(),
      flutterId: generateFlutterId(),
      username,
      handle: generateHandle(username),
      phone,
      password,
      isAdmin: isFirstUser,
      isDeveloper: false,
      createdAt: Date.now(),
      online: true,
      lastSeen: Date.now()
    };

    allUsers.push(newUser);
    saveUsers(allUsers);
    setUser(newUser);
    setCurrentUser(newUser);
    setUsers(allUsers);
    return newUser;
  };

  const logout = () => {
    if (user) {
      const allUsers = getUsers();
      const userIndex = allUsers.findIndex(u => u.id === user.id);
      if (userIndex >= 0) {
        allUsers[userIndex].online = false;
        allUsers[userIndex].lastSeen = Date.now();
        saveUsers(allUsers);
      }
    }
    setUser(null);
    setCurrentUser(null);
  };

  const deleteUser = (userId: string) => {
    const allUsers = getUsers().filter(u => u.id !== userId);
    saveUsers(allUsers);
    setUsers(allUsers);
  };

  const updateUser = (updatedUser: User) => {
    const allUsers = getUsers();
    const index = allUsers.findIndex(u => u.id === updatedUser.id);
    if (index >= 0) {
      allUsers[index] = updatedUser;
      saveUsers(allUsers);
      setUsers(allUsers);
      if (user?.id === updatedUser.id) {
        setUser(updatedUser);
        setCurrentUser(updatedUser);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, users, login, register, logout, updateUsers, deleteUser, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
