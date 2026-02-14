import { useLocation } from 'react-router-dom'
import Login from './Login'
import ChangePassword from './ChangePassword'

function AuthHome() {
	const location = useLocation()
	const path = location.pathname.toLowerCase()

	if (path.endsWith('/changepassword')) {
		return <ChangePassword mode="page-first-login" />
	}

	return <Login />
}

export default AuthHome
