import { useCallback, useState } from 'react';
import ProjectShowcase from './ProjectShowcase';
import ProjectsHall from './ProjectsHall';

const PROJECTS = [
  {
    key: 'smartsoft',
    number: '01',
    title: 'Smartsoft Attendance',
    short: 'Smartsoft Attendance',
    client: 'Smartsoft IT System Solution',
    description:
      'Attendance system with an admin website, an employee web app and an Android app: time in and out with a face check and GPS, day and night shifts with breaks, leave, overtime and schedule change requests, trips, approvals, live map, chat, reports and payroll hours.',
    tags: ['PHP', 'MySQL', 'PWA', 'Flutter'],
    showcase: {
      image: '/images/projects/smartsoft.jpg',
      alt: 'Smartsoft Attendance admin website, Payroll page with payable hours per employee',
      kicker: 'Highlight',
      heading: 'Payroll hours, ready',
      text: 'Payable hours for every employee for each half of the month: regular hours and approved overtime, with lates that weren’t offset, undertime and unpaid breaks already taken out. One click downloads the sheet to Excel.',
      features: [
        {
          title: 'The employee phone app',
          text: 'Employees time in and out from the Android app or the web app, take their breaks, follow their trip stop by stop with Arrived and Done, and check their own days, hours, lates and overtime for the month.',
          // Shown as a card stack you can drag or click through
          stack: [
            {
              src: '/images/projects/smartsoft-app-home.jpg',
              alt: 'Phone app home screen before Time In, with the shift bar and today’s breaks',
              title: 'Time in and out',
              text: 'The home screen shows today’s shift at a glance: a live clock, a bar from the start to the end of the shift, the scheduled breaks, and one slide to Time In, checked with the employee’s face and GPS.'
            },
            {
              src: '/images/projects/smartsoft-app-itinerary.jpg',
              alt: 'Phone app itinerary with a two-stop client visit',
              title: 'Itinerary, stop by stop',
              text: 'For client visits and events, employees see each stop with its planned arrive and finish times, tap Arrived and Done at each place, get directions, and write a trip report at the end. Their location is shared only during the trip.'
            },
            {
              src: '/images/projects/smartsoft-app-attendance.jpg',
              alt: 'Phone app attendance for the month',
              title: 'My attendance',
              text: 'Employees check their own month: days worked, total hours, lates, undertime and overtime, plus every Time In and Time Out with its status.'
            },
            {
              src: '/images/projects/smartsoft-app-requests.jpg',
              alt: 'Phone app trip request with Event, Client visit and Purchasing',
              title: 'Requests from the phone',
              text: 'Leave, overtime, schedule changes and trips (events, client visits and purchasing) are filed from the phone, and each one shows its approval status.'
            },
            {
              src: '/images/projects/smartsoft-app-chat.jpg',
              alt: 'Phone app chats with the department group and a private chat',
              title: 'Team chat',
              text: 'Every department has its own group chat, and anyone can start a private chat with a co-worker or an admin, with unread counts on each chat.'
            },
            {
              src: '/images/projects/smartsoft-app-profile.jpg',
              alt: 'Phone app profile with the registered face scan',
              title: 'Profile and face scan',
              text: 'Employees see their details and their registered face scan, which Time In uses to confirm it is really them.'
            }
          ]
        },
        {
          title: 'Approvals in one place',
          text: 'Leave, overtime, schedule change and client visit or field work requests from the app land on one page with the reason for each, so admins can approve or reject them in a click.',
          image: '/images/projects/smartsoft-approvals.jpg',
          alt: 'Smartsoft Attendance approvals page'
        },
        {
          title: 'Reports and off-setting',
          text: 'Daily, weekly and monthly reports of lates, undertime and approved overtime per employee. A late employee can stay longer to offset it, and every third late in a month becomes a half day. Download as Excel, PDF or CSV.',
          image: '/images/projects/smartsoft-reports.jpg',
          alt: 'Smartsoft Attendance monthly report'
        },
        {
          title: 'English and Japanese',
          text: 'The whole admin website switches between English and Japanese with one tap, saved per admin. Here is the calendar in Japanese, with holidays, leave and requests waiting for approval.',
          image: '/images/projects/smartsoft-calendar-ja.jpg',
          alt: 'Smartsoft Attendance calendar in Japanese'
        }
      ]
    }
  },
  {
    key: 'hoa',
    number: '02',
    title: 'HOA Reservation System',
    short: 'HOA Reservation',
    client: "Homeowners' association",
    description:
      'Reservation website for a homeowners’ association: residents and guests book facilities online, and the admin side manages and approves the reservations.',
    tags: ['PHP', 'Bootstrap', 'MySQL'],
    showcase: {
      image: '/images/projects/hoa.jpg',
      alt: 'HOA Reservation System guest page with a wall of facility photos',
      kicker: 'Highlight',
      heading: 'The photo wall landing page',
      text: 'A moving wall of the association’s own court and clubhouse photos sits behind the headline. Guests see what’s free, send a booking request in a minute, then pay online or at the office.',
      features: [
        {
          title: 'The guest website',
          text: 'What residents and guests see when they book.',
          // Wide screenshots in a card stack you can drag or click through
          stackAspect: '1860 / 896',
          stack: [
            {
              src: '/images/projects/hoa-guest-landing.jpg',
              alt: 'HOA guest landing page with a photo wall',
              title: 'Book in a minute',
              text: 'The landing page puts a moving wall of the association’s own photos behind the headline, shows whether the office is open right now, and has buttons to book a court or the clubhouse straight away.'
            },
            {
              src: '/images/projects/hoa-guest-courts.jpg',
              alt: 'HOA guest courts section',
              title: 'Courts by the hour',
              text: 'Basketball and volleyball courts with real photos you can flip through, and the hourly rate shown up front.'
            },
            {
              src: '/images/projects/hoa-guest-clubhouse.jpg',
              alt: 'HOA guest clubhouse section',
              title: 'Clubhouse for events',
              text: 'The clubhouse is booked per event, with its opening hours, the refundable deposit and extras like chairs, a sound system and tables listed before you book.'
            },
            {
              src: '/images/projects/hoa-guest-how.jpg',
              alt: 'HOA guest how booking works section',
              title: 'Booking in three steps',
              text: 'Pick a date and time, send the request and get a reference number on the spot while the slot is held for 48 hours, then pay with GCash, Maya or bank transfer, or at the office.'
            }
          ]
        },
        {
          title: 'Check these first',
          text: 'The admin dashboard opens on what needs attention: online payments to check, unpaid bookings, overdue parking bills and parking slots taken. Tap a number to open its list.',
          image: '/images/projects/hoa-admin-dashboard.jpg',
          alt: 'HOA admin dashboard'
        },
        {
          title: 'Facilities and rates',
          text: 'Admins set each facility’s homeowner and guest rates, deposit, opening hours and QR link, switch facilities on or off, and block out dates for maintenance.',
          image: '/images/projects/hoa-admin-facilities.jpg',
          alt: 'HOA admin facilities page'
        },
        {
          title: 'Bookings calendar',
          text: 'Every booking in a month, week or list view, coloured as pending, confirmed or completed, with the month’s bookings and expected income underneath. Click a day to add a booking.',
          image: '/images/projects/hoa-admin-calendar.jpg',
          alt: 'HOA admin calendar page'
        }
      ]
    }
  }
];

// Every screenshot of every project, hung in order on the gallery walls
const PRINTS = PROJECTS.flatMap(project => {
  const { showcase } = project;
  const base = { project: project.key, projectTitle: project.title, tags: project.tags };
  return [
    { ...base, src: showcase.image, title: showcase.heading },
    ...showcase.features.flatMap(feature =>
      feature.stack
        ? feature.stack.map(item => ({ ...base, src: item.src, title: item.title }))
        : [{ ...base, src: feature.image, title: feature.title }]
    )
  ];
});

export default function Projects() {
  const [active, setActive] = useState(null);
  const close = useCallback(() => setActive(null), []);

  return (
    <>
      <ProjectsHall projects={PROJECTS} prints={PRINTS} onOpen={setActive} />
      <ProjectShowcase project={active} onClose={close} />
    </>
  );
}
