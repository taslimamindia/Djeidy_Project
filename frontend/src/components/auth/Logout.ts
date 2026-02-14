import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { logout } from '../../services/auth'

function Logout() {
	const navigate = useNavigate()

	useEffect(() => {
		;(async () => {
			await logout()
			navigate('/login', { replace: true })
		})()
	}, [navigate])

	return null
}

export default Logout
