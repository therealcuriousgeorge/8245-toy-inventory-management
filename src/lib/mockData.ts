export type Toy = {
  id: string
  name: string
  description: string
  /** Public URL (e.g. Vercel Blob); when absent, UI falls back to `image` then placeholder. */
  image_url?: string | null
  image: string
  tags: string[]
  domains: string[]
  suitableFor: ('Rishaan' | 'Yashu' | 'Both')[]
  storageLocation: string
  condition: 'Good' | 'Fair' | 'Needs Repair'
  aacWords: string[]
  lastUsed: string
  usageCount: number
  notes?: string
}

export const mockToys: Toy[] = [
  {
    id: 't1',
    name: 'Duplo Train Set',
    description:
      'Classic motorized train set with tracks, bridges, and cargo blocks.',
    image: 'https://picsum.photos/seed/duplo/400/300',
    tags: ['Building', 'Vehicles', 'Cause & Effect'],
    domains: ['Motor', 'Cognitive', 'Social'],
    suitableFor: ['Both'],
    storageLocation: 'Playroom Bin A',
    condition: 'Good',
    aacWords: ['Go', 'Stop', 'More', 'Train', 'Fast'],
    lastUsed: '2023-10-25T10:00:00Z',
    usageCount: 45,
    notes:
      'Yashu loves pushing the button to start it. Rishaan likes building complex tracks.',
  },
  {
    id: 't2',
    name: 'Kinetic Sand Kit',
    description: 'Sensory sand with molds and small construction vehicles.',
    image: 'https://picsum.photos/seed/sand/400/300',
    tags: ['Sensory', 'Calming', 'Messy Play'],
    domains: ['Sensory', 'Motor', 'Creative'],
    suitableFor: ['Both'],
    storageLocation: 'Garage Shelf',
    condition: 'Fair',
    aacWords: ['Dig', 'Pour', 'Soft', 'Help', 'Make'],
    lastUsed: '2023-10-20T14:30:00Z',
    usageCount: 22,
    notes: 'Great for calming down before dinner. Needs a drop cloth.',
  },
  {
    id: 't3',
    name: 'Wooden Shape Sorter',
    description: 'Classic shape sorting cube with 12 colorful wooden blocks.',
    image: 'https://picsum.photos/seed/shapes/400/300',
    tags: ['Puzzle', 'Educational', 'Quiet Play'],
    domains: ['Cognitive', 'Motor'],
    suitableFor: ['Yashu'],
    storageLocation: 'Living Room Shelf',
    condition: 'Good',
    aacWords: ['In', 'Out', 'Turn', 'Help', 'Done'],
    lastUsed: '2023-10-26T09:15:00Z',
    usageCount: 30,
  },
  {
    id: 't4',
    name: 'Magna-Tiles',
    description: '100-piece clear colors set for 3D building.',
    image: 'https://picsum.photos/seed/magna/400/300',
    tags: ['Building', 'Open-ended', 'STEM'],
    domains: ['Cognitive', 'Motor', 'Creative'],
    suitableFor: ['Both'],
    storageLocation: 'Playroom Bin B',
    condition: 'Good',
    aacWords: ['Build', 'Up', 'Down', 'Crash', 'More'],
    lastUsed: '2023-10-24T16:00:00Z',
    usageCount: 80,
  },
  {
    id: 't5',
    name: 'Play Kitchen',
    description: 'Wooden pretend play kitchen with pots, pans, and fake food.',
    image: 'https://picsum.photos/seed/kitchen/400/300',
    tags: ['Pretend Play', 'Roleplay', 'Social'],
    domains: ['Social', 'Language', 'Creative'],
    suitableFor: ['Both'],
    storageLocation: 'Playroom Corner',
    condition: 'Needs Repair',
    aacWords: ['Eat', 'Drink', 'Hot', 'Cook', 'Give'],
    lastUsed: '2023-10-21T11:00:00Z',
    usageCount: 120,
    notes: 'Oven door hinge is loose, needs tightening.',
  },
  {
    id: 't6',
    name: 'Sensory Water Beads',
    description: 'Expandable colorful beads for tactile bin play.',
    image: 'https://picsum.photos/seed/beads/400/300',
    tags: ['Sensory', 'Calming', 'Water Play'],
    domains: ['Sensory', 'Motor'],
    suitableFor: ['Rishaan'],
    storageLocation: 'Kitchen Cabinet',
    condition: 'Good',
    aacWords: ['Wet', 'Squishy', 'Look', 'Feel', 'More'],
    lastUsed: '2023-09-15T10:00:00Z',
    usageCount: 15,
    notes: 'Supervise closely, choking hazard for younger kids.',
  },
  {
    id: 't7',
    name: 'Musical Instruments Set',
    description: 'Tambourine, maracas, xylophone, and bells.',
    image: 'https://picsum.photos/seed/music/400/300',
    tags: ['Music', 'Loud', 'Active'],
    domains: ['Creative', 'Sensory', 'Motor'],
    suitableFor: ['Both'],
    storageLocation: 'Living Room Basket',
    condition: 'Fair',
    aacWords: ['Play', 'Loud', 'Stop', 'Listen', 'Shake'],
    lastUsed: '2023-10-26T15:30:00Z',
    usageCount: 60,
  },
  {
    id: 't8',
    name: 'Balance Bike',
    description: 'Lightweight toddler balance bike.',
    image: 'https://picsum.photos/seed/bike/400/300',
    tags: ['Outdoor', 'Active', 'Gross Motor'],
    domains: ['Motor', 'Sensory'],
    suitableFor: ['Yashu'],
    storageLocation: 'Garage',
    condition: 'Good',
    aacWords: ['Go', 'Fast', 'Stop', 'Ride', 'Help'],
    lastUsed: '2023-10-22T16:00:00Z',
    usageCount: 40,
  },
  {
    id: 't9',
    name: 'Lego Classic Box',
    description: 'Large box of assorted standard Lego bricks.',
    image: 'https://picsum.photos/seed/lego/400/300',
    tags: ['Building', 'Fine Motor', 'Quiet Play'],
    domains: ['Motor', 'Cognitive', 'Creative'],
    suitableFor: ['Rishaan'],
    storageLocation: 'Bedroom Closet',
    condition: 'Good',
    aacWords: ['Put', 'Take', 'Look', 'Make', 'Need'],
    lastUsed: '2023-10-25T18:00:00Z',
    usageCount: 95,
  },
  {
    id: 't10',
    name: 'Finger Paints',
    description: 'Washable non-toxic finger paints in 6 colors.',
    image: 'https://picsum.photos/seed/paint/400/300',
    tags: ['Art', 'Messy Play', 'Sensory'],
    domains: ['Creative', 'Sensory', 'Motor'],
    suitableFor: ['Both'],
    storageLocation: 'Craft Drawer',
    condition: 'Good',
    aacWords: ['Color', 'Paint', 'Messy', 'Wash', 'Look'],
    lastUsed: '2023-08-10T14:00:00Z',
    usageCount: 18,
  },
  {
    id: 't11',
    name: 'Pop-up Play Tent',
    description: 'Foldable rocket ship play tent.',
    image: 'https://picsum.photos/seed/tent/400/300',
    tags: ['Pretend Play', 'Calming', 'Hideout'],
    domains: ['Social', 'Sensory'],
    suitableFor: ['Both'],
    storageLocation: 'Bedroom Closet',
    condition: 'Needs Repair',
    aacWords: ['In', 'Out', 'Hide', 'Dark', 'Come'],
    lastUsed: '2023-09-05T09:00:00Z',
    usageCount: 25,
    notes: 'One of the support poles is bent.',
  },
  {
    id: 't12',
    name: 'Animal Figurines',
    description: 'Set of 20 realistic farm and jungle animals.',
    image: 'https://picsum.photos/seed/animals/400/300',
    tags: ['Pretend Play', 'Animals', 'Small World'],
    domains: ['Language', 'Social', 'Cognitive'],
    suitableFor: ['Both'],
    storageLocation: 'Playroom Bin C',
    condition: 'Good',
    aacWords: ['Animal', 'Walk', 'Eat', 'Sleep', 'Say'],
    lastUsed: '2023-10-23T10:30:00Z',
    usageCount: 55,
  },
]

export const mockStats = {
  totalToys: 124,
  usedThisWeek: 18,
  domainsCovered: 5,
  sessionsLogged: 8,
}

export const mockAiResponses = [
  {
    query: 'rainy day',
    title: 'Rainy Day Indoor Obstacle Course',
    description:
      "Use the Pop-up Play Tent as a tunnel, set up the Balance Bike for a short straight run down the hall, and end with a 'calm down' station using Kinetic Sand.",
    roles: {
      Rishaan: 'Can design the course and time how fast they go.',
      Yashu: 'Can practice navigating the tunnel and riding the bike.',
    },
    aacWords: ['Go', 'Fast', 'In', 'Out', 'Stop'],
  },
  {
    query: 'calming',
    title: 'Quiet Sensory Time',
    description:
      'Dim the lights and set up the Kinetic Sand Kit and Sensory Water Beads on a towel in the kitchen.',
    roles: {
      Rishaan: 'Can sort the water beads by color.',
      Yashu: 'Can use molds with the kinetic sand.',
    },
    aacWords: ['Soft', 'Quiet', 'Feel', 'Help', 'More'],
  },
]
