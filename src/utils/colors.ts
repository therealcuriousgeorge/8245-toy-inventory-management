export const getChildColor = (child: string) => {
  switch (child) {
    case 'Rishaan':
      return 'blue'
    case 'Yashu':
      return 'green'
    case 'Both':
      return 'purple'
    default:
      return 'gray'
  }
}

export const getDomainColor = (domain: string) => {
  switch (domain) {
    case 'Motor':
      return 'orange'
    case 'Sensory':
      return 'teal'
    case 'Cognitive':
      return 'cyan'
    case 'Language':
      return 'pink'
    case 'Social':
      return 'yellow'
    case 'Creative':
      return 'purple'
    default:
      return 'gray'
  }
}

export const getConditionColor = (condition: string) => {
  switch (condition) {
    case 'Good':
      return 'green'
    case 'Fair':
      return 'yellow'
    case 'Needs Repair':
      return 'red'
    default:
      return 'gray'
  }
}
