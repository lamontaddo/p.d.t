export const visitImages = [
    {
      id: 'worship-1',
      src: '/images/worship-1.webp',
      alt: 'P.D.T. worship experience — photo 1',
      orientation: 'landscape',
      hero: true,
    },
    {
      id: 'worship-2',
      src: '/images/worship-2.webp',
      alt: 'P.D.T. worship experience — photo 2',
      orientation: 'landscape',
      hero: true,
    },
    {
      id: 'worship-3',
      src: '/images/worship-3.webp',
      alt: 'P.D.T. worship experience — photo 3',
      orientation: 'landscape',
      hero: true,
    },
    {
      id: 'worship-4',
      src: '/images/worship-4.webp',
      alt: 'P.D.T. worship experience — photo 4',
      orientation: 'portrait',
      hero: false,
    },
  ]
  
  export const visitHeroImages = visitImages.filter(
    (image) => image.hero
  )