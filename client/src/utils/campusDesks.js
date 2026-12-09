export const CAMPUS_DROPOFF_DESKS = Object.freeze({
  'Main Gate': {
    desk: 'Main Gate Security Booth',
    hours: 'Open 24/7',
    walk: 'Right at the main campus entrance turnstiles.'
  },
  Parking: {
    desk: 'Main Gate Security Booth',
    hours: 'Open 24/7',
    walk: '2 min walk south from the parking lot exit.'
  },
  'Admin Block': {
    desk: 'Admin Block Central Lost & Found Desk',
    hours: 'Mon–Sat, 8:30 AM – 6:30 PM',
    walk: 'Ground floor reception, next to Student Services.'
  },
  'Academic Block': {
    desk: 'Academic Block Ground Floor Guard Desk',
    hours: 'Mon–Sat, 7:30 AM – 8:30 PM',
    walk: 'By the main atrium staircase opposite Lecture Hall 1.'
  },
  Library: {
    desk: 'Library Circulation & Security Counter',
    hours: 'Daily, 8:00 AM – 10:00 PM',
    walk: 'Immediately inside the library entrance gates.'
  },
  Cafeteria: {
    desk: 'Library Circulation Counter / Academic Guard Desk',
    hours: 'Daily, 8:00 AM – 10:00 PM',
    walk: '2 min walk west toward the Library entrance.'
  },
  'Sports Complex': {
    desk: 'Sports Complex Equipment & Security Desk',
    hours: 'Daily, 6:00 AM – 9:30 PM',
    walk: 'At the indoor court check-in counter.'
  },
  'Hostel A': {
    desk: 'Hostel A Warden & Night Security Desk',
    hours: 'Open 24/7',
    walk: 'Ground floor lobby beside the main biometric gate.'
  },
  'Hostel B': {
    desk: 'Hostel B Warden & Night Security Desk',
    hours: 'Open 24/7',
    walk: 'Ground floor lobby beside the east entrance.'
  }
});

export function getDropoffDesk(zone) {
  return (
    CAMPUS_DROPOFF_DESKS[zone] || {
      desk: 'Main Gate Security Desk',
      hours: 'Open 24/7',
      walk: 'Hand in found items at the nearest campus security booth.'
    }
  );
}
