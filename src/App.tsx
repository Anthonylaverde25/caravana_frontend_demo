import { Container, Typography, Box, Tabs, Tab } from '@mui/material'
import { useState } from 'react'
import Header from './components/Header'
import UploadSection from './components/UploadSection'
import TemplateGenerator from './components/TemplateGenerator'
import CaravanRecords from './components/CaravanRecords'
import Footer from './components/Footer'
import AssessmentIcon from '@mui/icons-material/Assessment'
import GridOnIcon from '@mui/icons-material/GridOn'
import StorageIcon from '@mui/icons-material/Storage'

function App() {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const titles = [
    'Analizador Documental AI',
    'Generador de Planillas',
    'Base de Datos Ganadera'
  ];

  const descriptions = [
    'Importa tus planillas de campo, archivos locales o almacenamiento en la nube para procesamiento automático con Azure y Google AI.',
    'Configura y genera planillas en blanco profesionales listas para imprimir y llevar al campo.',
    'Visualiza y gestiona todos tus registros de animales procesados y guardados en el sistema.'
  ];

  return (
    <>
      <Header />
      <Box 
        component="main" 
        sx={{ 
          pt: 12, 
          pb: 12, 
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          backgroundColor: 'background.default'
        }}
      >
        <Container maxWidth="xl" sx={{ width: '100%', px: { xs: 2, md: 6 } }}>
          <Box className="no-print" sx={{ mb: 6, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Typography variant="h1" gutterBottom sx={{ color: 'text.primary', fontWeight: 500 }}>
              {titles[activeTab]}
            </Typography>
            <Typography variant="body1" sx={{ color: 'text.secondary', maxWidth: 672 }}>
              {descriptions[activeTab]}
            </Typography>

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mt: 4, width: '100%', maxWidth: 800 }}>
              <Tabs 
                value={activeTab} 
                onChange={handleTabChange} 
                variant="fullWidth"
                aria-label="workspace categories"
              >
                <Tab 
                  icon={<AssessmentIcon />} 
                  iconPosition="start" 
                  label="Analizador OCR" 
                />
                <Tab 
                  icon={<GridOnIcon />} 
                  iconPosition="start" 
                  label="Generador de Planillas" 
                />
                <Tab 
                  icon={<StorageIcon />} 
                  iconPosition="start" 
                  label="Registros" 
                />
              </Tabs>
            </Box>
          </Box>

          <Box sx={{ mt: 2 }}>
            {activeTab === 0 && <UploadSection />}
            {activeTab === 1 && <TemplateGenerator />}
            {activeTab === 2 && <CaravanRecords />}
          </Box>
        </Container>
      </Box>
      <Footer />
    </>
  )
}

export default App
