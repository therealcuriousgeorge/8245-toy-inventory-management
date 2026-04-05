import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Navigation } from './Navigation'
import { Dashboard } from './pages/Dashboard'
import { Inventory } from './pages/Inventory'
import { ToyDetail } from './pages/ToyDetail'
import { Planner } from './pages/Planner'
import { Journal } from './pages/Journal'
import { Insights } from './pages/Insights'

function App() {
  return (
    <BrowserRouter>
      <Navigation>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/toys" element={<Inventory />} />
          <Route path="/toys/:id" element={<ToyDetail />} />
          <Route path="/planner" element={<Planner />} />
          <Route path="/journal" element={<Journal />} />
          <Route path="/insights" element={<Insights />} />
        </Routes>
      </Navigation>
    </BrowserRouter>
  )
}

export default App
