export const prayerCategories = [
    { value: 'general', label: 'General Prayer' },
    { value: 'healing', label: 'Healing' },
    { value: 'family', label: 'Family' },
    { value: 'finances', label: 'Finances' },
    { value: 'grief', label: 'Grief & Loss' },
    { value: 'guidance', label: 'Guidance' },
    { value: 'spiritual_growth', label: 'Spiritual Growth' },
    { value: 'thanksgiving', label: 'Thanksgiving' },
    { value: 'other', label: 'Other' },
  ]
  
  export function getPrayerCategoryLabel(value) {
    return prayerCategories.find(
      (category) => category.value === value
    )?.label || 'General Prayer'
  }