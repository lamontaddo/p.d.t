
export const contactCategories = [
    {
      value: 'general',
      label: 'General Inquiry',
    },
    {
      value: 'membership',
      label: 'Membership',
    },
    {
      value: 'pastoral_care',
      label: 'Pastoral Care',
    },
    {
      value: 'events',
      label: 'Events',
    },
    {
      value: 'administration',
      label: 'Administration',
    },
    {
      value: 'other',
      label: 'Other',
    },
  ]
  
  export const contactStatuses = [
    {
      value: 'new',
      label: 'New',
    },
    {
      value: 'reviewed',
      label: 'Reviewed',
    },
    {
      value: 'responded',
      label: 'Responded',
    },
  ]
  
  export function getContactCategoryLabel(value) {
    return (
      contactCategories.find(
        (category) => category.value === value
      )?.label || 'General Inquiry'
    )
  }
  
  export function getContactStatusLabel(value) {
    return (
      contactStatuses.find(
        (status) => status.value === value
      )?.label || 'Unknown'
    )
  }
  