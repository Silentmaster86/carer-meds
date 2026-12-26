import { createContext, useContext, type ReactNode } from 'react'
import type { CarerMedsDb } from './db'
import { createRepository, type Repository } from './repository'

interface RepositoryValue {
  db: CarerMedsDb
  repo: Repository
}

const RepositoryContext = createContext<RepositoryValue | null>(null)

export function RepositoryProvider({ db, children }: { db: CarerMedsDb; children: ReactNode }) {
  return <RepositoryContext.Provider value={{ db, repo: createRepository(db) }}>{children}</RepositoryContext.Provider>
}

export function useRepository(): RepositoryValue {
  const value = useContext(RepositoryContext)
  if (!value) throw new Error('useRepository must be used inside RepositoryProvider')
  return value
}
