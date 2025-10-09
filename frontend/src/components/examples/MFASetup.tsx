import MFASetup from '../MFASetup'

export default function MFASetupExample() {
  return (
    <div className="p-8">
      <MFASetup
        isEnabled={true}
        onToggle={(enabled) => console.log('MFA toggled:', enabled)}
        onVerify={(code) => console.log('MFA verified:', code)}
      />
    </div>
  )
}
