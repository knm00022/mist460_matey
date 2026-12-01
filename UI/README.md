# Study Rooms UI

React + Vite front end for the study room reservation APIs in `../API`.

## Run locally

```bash
# terminal 1 – the API
cd API && ../mist460_matey_venv/bin/uvicorn main_apis:app --port 8000

# terminal 2 – the UI (proxies API calls to port 8000)
cd UI && npm install && npm run dev
```

Open http://localhost:5173.

## Build and deploy

```bash
cd UI && npm run build
```

The build is written to `API/static`. `main_apis.py` serves it, so the UI and the
APIs share the same Azure Web App URL. Deploy the `API` folder as usual; rebuild
before every deploy that includes UI changes.

## Pages

| Route | Who | APIs |
| --- | --- | --- |
| `/login` | everyone | `authenticate_user`, `register_user` |
| `/rooms` | User, Admin | `check_room_availability`, `start_reservation`, `hold_slot`, `confirm_reservation`, `cancel_reservation` |
| `/reservations`, `/reservations/:id` | User, Admin | `get_user_reservations`, `get_reservation_details`, `cancel_reservation`, `check_in`, `check_out` |
| `/status` | User, Admin | `get_occupancy_status_for_all_rooms` (green = Vacant, red = Occupied) |
| `/admin` | Admin | `create_room_availability_between_dates` |

## Reservation rules in the UI

- Slots are 15 minutes; up to 8 back-to-back slots (2 hours) in one room.
- The 10-minute hold starts when `start_reservation` runs (same clock as the database).
- There is no API to release a single slot, so **Clear** cancels the pending
  reservation and you start again.
- The database still enforces every rule; its error messages appear as toasts.
