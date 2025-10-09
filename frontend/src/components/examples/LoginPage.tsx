import LoginPage from '../LoginPage'

export default function LoginPageExample() {
  return (
    <LoginPage
      tenantName="Acme Corp"
      onLogin={(username, password) => console.log('Login:', { username, password })}
    />
  )
}
