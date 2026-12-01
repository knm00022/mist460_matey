import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

// The reservation being built on the Find a room page.
// startedAt mirrors ReservationDateTime on the server: the 10-minute hold
// clock starts when start_reservation runs, not when the first slot is held.
const empty = { reservationId: null, startedAt: null, room: null, date: null, slots: [] }

export const useReservation = create(
  persist(
    (set) => ({
      ...empty,
      search: null, // last search, so a refresh can re-run it

      begin: (reservationId) => set({ reservationId, startedAt: Date.now() }),

      addSlot: (room, date, slot) =>
        set((state) => ({
          room,
          date,
          slots: [...state.slots, slot].sort((a, b) => a.start - b.start),
        })),

      clear: () => set(empty),

      setSearch: (search) => set({ search }),
    }),
    { name: 'study-rooms-reservation', storage: createJSONStorage(() => sessionStorage) },
  ),
)
