import { describe, expect, it } from 'vitest'
import { describePresence } from './presence'

describe('describePresence', () => {
  it('handles an empty room', () => expect(describePresence([])).toBe('No one else is here yet'))
  it('names one person', () => expect(describePresence(['Rafi'])).toBe('Rafi is in the call'))
  it('names two people', () => expect(describePresence(['Rafi', 'Nadia'])).toBe('Rafi and Nadia are in the call'))
  it('summarises three', () => expect(describePresence(['Rafi', 'Nadia', 'Tanvir'])).toBe('Rafi, Nadia and 1 other are in the call'))
  it('summarises four', () => expect(describePresence(['A', 'B', 'C', 'D'])).toBe('A, B and 2 others are in the call'))
})
