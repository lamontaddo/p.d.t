
export const churchInfo = {
    name: 'Greater Praise and Deliverance Tabernacle',
    fullName:
      'Greater Praise and Deliverance Tabernacle Church of God in Christ',
  
    address: {
      street: '4105 Alton Street',
      city: 'Capitol Heights',
      state: 'MD',
      zip: '20743',
      country: 'USA',
    },
  
    timezone: 'America/New_York',
  
    schedule: [
      {
        id: 'sunday-school',
        day: 0,
        time: '09:30',
        title: 'Sunday School',
        category: 'education',
      },
      {
        id: 'intercessory-prayer',
        day: 0,
        time: '11:00',
        title: 'Intercessory Prayer',
        category: 'prayer',
      },
      {
        id: 'morning-worship',
        day: 0,
        time: '11:15',
        title: 'Morning Worship',
        category: 'worship',
        featured: true,
      },
      {
        id: 'evening-worship',
        day: 0,
        time: '16:00',
        title: 'Evening Worship',
        category: 'worship',
        occurrence: 3,
      },
      {
        id: 'tuesday-prayer',
        day: 2,
        time: '12:00',
        title: 'Noonday Prayer',
        category: 'prayer',
      },
      {
        id: 'table-on-tuesday',
        day: 2,
        time: '19:30',
        title: 'Table on Tuesday',
        description: 'With Pastor & Co-Pastor',
        category: 'education',
      },
      {
        id: 'choir-rehearsal',
        day: 3,
        time: '19:00',
        title: 'Choir & Praise Team Rehearsal',
        category: 'music',
      },
      {
        id: 'thursday-prayer',
        day: 4,
        time: '12:00',
        title: 'Noonday Prayer',
        category: 'prayer',
      },
    ],
  }
  
  export const churchAddress = [
    churchInfo.address.street,
    churchInfo.address.city,
    `${churchInfo.address.state} ${churchInfo.address.zip}`,
    churchInfo.address.country,
  ].join(', ')
  
  export const churchMaps = {
    google: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(churchAddress)}`,
  
    apple: `https://maps.apple.com/?daddr=${encodeURIComponent(churchAddress)}`,
  
    embed: `https://maps.google.com/maps?q=${encodeURIComponent(churchAddress)}&z=16&output=embed`,
  }
  