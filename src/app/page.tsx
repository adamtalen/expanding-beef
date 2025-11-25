
export default function MaintenancePage() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      fontFamily: 'sans-serif',
      backgroundColor: '#f8f9fa',
      color: '#343a40',
      textAlign: 'center',
      padding: '20px'
    }}>
      <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Site Offline for Maintenance</h1>
      <p style={{ fontSize: '1.2rem', maxWidth: '600px' }}>
        This application is temporarily unavailable while we perform updates.
        Please check back later.
      </p>
    </div>
  );
}
