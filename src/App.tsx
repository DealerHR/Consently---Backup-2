import React from 'react'
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom'
import ConsentForm from './components/ConsentForm'
import AdminPage from './components/AdminPage'
import AuthGuard from './components/AuthGuard'

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<ConsentForm />} />
        <Route path="/admin" element={
          <AuthGuard>
            <AdminPage />
          </AuthGuard>
        } />
      </Routes>
    </Router>
  )
}

export default App