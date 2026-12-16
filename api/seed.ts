import milo from '../contracts/milo.json' with { type: 'json' }
import type { NewProject, PetInput } from '../contracts/v1.ts'

type Seed = NewProject & { id: string; gifts: number; views: number }
function project(
  name: string,
  species: PetInput['species'],
  primaryColor: PetInput['primaryColor'],
  sex: PetInput['sex'],
  ageMonths: number,
  size: PetInput['size'],
  budget: number,
  gifts: number,
  views: number,
): Seed {
  return {
    id: name.toLowerCase(),
    name,
    pet: { species, ageMonths, sex, size, primaryColor },
    beneficiary: 'Harbor Paws (Demo)',
    budgetNote: 'One week of ' + species + ' food. Illustrative budget only.',
    targetNetSen: budget * 100,
    gifts,
    views,
  }
}
export const seeds: Seed[] = [
  {
    id: 'milo',
    name: milo.name,
    pet: milo.pet as PetInput,
    beneficiary: milo.beneficiary,
    budgetNote: milo.budgetNote,
    targetNetSen: milo.targetNetSen,
    gifts: 6,
    views: 2,
  },
  project('Pepper', 'dog', 'black', 'female', 36, 'small', 85, 4, 5),
  project('Nori', 'cat', 'white', 'female', 8, 'small', 55, 3, 7),
  project('Sunny', 'dog', 'white', 'male', 24, 'medium', 90, 8, 10),
  project('Olive', 'cat', 'brown', 'female', 42, 'medium', 65, 2, 12),
  project('Mochi', 'dog', 'golden', 'male', 10, 'medium', 75, 6, 14),
  project('Luna', 'cat', 'gray', 'female', 5, 'small', 45, 4, 16),
  project('Bean', 'dog', 'black', 'male', 3, 'medium', 60, 3, 19),
]
