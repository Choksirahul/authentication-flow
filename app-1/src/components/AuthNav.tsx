import { NavLink } from 'react-router-dom'

export function AuthNav() {
  return (
    <div className="mode-toggle" aria-label="Authentication navigation">
      <NavLink to="/login">Login</NavLink>
      <NavLink to="/signup">Signup</NavLink>
    </div>
  )
}
