import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import type { CarerMedsDb } from './db/db'
import { RepositoryProvider } from './db/RepositoryContext'
import { I18nProvider } from './i18n/I18nContext'
import { AboutPage } from './pages/AboutPage'
import { CalendarPage } from './pages/CalendarPage'
import { CollectionPage } from './pages/CollectionPage'
import { GpListPage } from './pages/GpListPage'
import { MedicineFormPage } from './pages/MedicineFormPage'
import { PeoplePage } from './pages/PeoplePage'
import { PersonFormPage } from './pages/PersonFormPage'
import { PersonPage } from './pages/PersonPage'
import { TodayPage } from './pages/TodayPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<TodayPage />} />
        <Route path="people" element={<PeoplePage />} />
        <Route path="people/new" element={<PersonFormPage />} />
        <Route path="people/:personId" element={<PersonPage />} />
        <Route path="people/:personId/edit" element={<PersonFormPage />} />
        <Route path="people/:personId/list" element={<GpListPage />} />
        <Route path="people/:personId/medicines/new" element={<MedicineFormPage />} />
        <Route path="medicines/:medicineId/edit" element={<MedicineFormPage />} />
        <Route path="medicines/:medicineId/collect" element={<CollectionPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="about" element={<AboutPage />} />
      </Route>
    </Routes>
  )
}

export default function App({ db }: { db: CarerMedsDb }) {
  return (
    <I18nProvider>
      <RepositoryProvider db={db}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </RepositoryProvider>
    </I18nProvider>
  )
}
