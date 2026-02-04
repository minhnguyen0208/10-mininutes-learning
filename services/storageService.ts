import { UserProfile, SavedItem } from '../types';

const USER_KEY = '10md_user';
const LIBRARY_KEY = '10md_library';

export const getUser = (): UserProfile | null => {
  const data = localStorage.getItem(USER_KEY);
  return data ? JSON.parse(data) : null;
};

export const saveUser = (user: UserProfile): void => {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
};

export const getLibrary = (): SavedItem[] => {
  const data = localStorage.getItem(LIBRARY_KEY);
  return data ? JSON.parse(data) : [];
};

export const addToLibrary = (item: SavedItem): void => {
  const items = getLibrary();
  items.push(item);
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(items));
  
  // Update user count
  const user = getUser();
  if (user) {
    user.savedCount = items.length;
    saveUser(user);
  }
};

export const isPremiumUser = (): boolean => {
  const user = getUser();
  return user?.isPremium || false;
};

export const hasReachedLimit = (): boolean => {
  const user = getUser();
  if (!user || user.isPremium) return false;
  return getLibrary().length >= 3; // Hardcoded limit from requirements
};

export const setPremiumStatus = (status: boolean) => {
    const user = getUser();
    if(user) {
        user.isPremium = status;
        saveUser(user);
    }
}