import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

// The signed-in AppUser: { AppUserID, FirstName, LastName, AppUserRole }
export const useSession = create(
  persist(
    (set) => ({
      user: null,
      signIn: (user) => set({ user }),
      signOut: () => set({ user: null }),
    }),
    { name: 'study-rooms-session', storage: createJSONStorage(() => sessionStorage) },
  ),
)

export const isAdmin = (user) => user?.AppUserRole?.toLowerCase() === 'admin'
