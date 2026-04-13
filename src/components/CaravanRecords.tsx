import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Card, 
  CardContent, 
  Typography, 
  Paper,
  CircularProgress,
  IconButton,
  Tooltip,
  InputAdornment,
  TextField,
  Chip,
  Button,
  Stack
} from '@mui/material';
import { 
  DataGrid, 
  GridToolbarContainer, 
  GridToolbarExport, 
  GridToolbarFilterButton,
  GridToolbarQuickFilter
} from '@mui/x-data-grid';
import type { GridColDef } from '@mui/x-data-grid';
import RefreshIcon from '@mui/icons-material/Refresh';
import ListAltIcon from '@mui/icons-material/ListAlt';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import TextSnippetIcon from '@mui/icons-material/TextSnippet';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface Caravan {
  id: number;
  identification: string;
  category: string | null;
  teeth: number;
  entry_weight: number | null;
  exit_weight: number | null;
  breed: string | null;
  sex: string | null;
  entry_date: string | null;
}

const CaravanRecords: React.FC = () => {
  const [caravans, setCaravans] = useState<Caravan[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCaravans = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/caravans');
      const data = await response.json();
      setCaravans(data);
    } catch (err) {
      console.error('Error fetching caravans:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCaravans();
  }, []);

  const exportToPdf = () => {
    const doc = new jsPDF();
    doc.text('Registros de Caravanas - Ganadería Inteligente', 14, 15);
    
    const tableData = caravans.map(c => [
      c.identification,
      c.category || '-',
      c.breed || '-',
      c.teeth.toString(),
      c.entry_weight?.toString() || '-',
      c.sex || '-',
      c.entry_date || '-'
    ]);

    (doc as any).autoTable({
      head: [['ID', 'Categoría', 'Raza', 'Dientes', 'Peso (Kg)', 'Sexo', 'Fecha']],
      body: tableData,
      startY: 25,
      theme: 'striped',
      headStyles: { fillColor: [26, 115, 232] }
    });

    doc.save(`registros_caravanas_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const exportToTxt = () => {
    let content = 'REGISTROS DE CARAVANAS\r\n';
    content += '----------------------\r\n\r\n';
    content += 'Identificación | Categoría | Raza | Dientes | Peso | Sexo | Fecha\r\n';
    content += '------------------------------------------------------------------\r\n';
    
    caravans.forEach(c => {
      content += `${c.identification.padEnd(14)} | ${ (c.category || '-').padEnd(10) } | ${ (c.breed || '-').padEnd(10) } | ${ c.teeth.toString().padEnd(7) } | ${ (c.entry_weight?.toString() || '-').padEnd(5) } | ${ (c.sex || '-').padEnd(4) } | ${ c.entry_date || '-' }\r\n`;
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `registros_caravanas_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const columns: GridColDef[] = [
    { field: 'identification', headerName: 'Identificación', width: 180, headerClassName: 'header-bold', filterable: true },
    { 
      field: 'category', 
      headerName: 'Categoría', 
      width: 150,
      filterable: true,
      renderCell: (params) => params.value ? (
        <Chip 
          label={params.value} 
          size="small" 
          variant="outlined" 
          color="primary"
          sx={{ textTransform: 'capitalize', fontWeight: 500 }}
        />
      ) : '-'
    },
    { field: 'breed', headerName: 'Raza', width: 130, filterable: true },
    { 
      field: 'teeth', 
      headerName: 'Dientes', 
      width: 100,
      filterable: true,
      renderCell: (params) => (
        <Typography variant="body2" sx={{ 
          bgcolor: 'rgba(0, 0, 0, 0.04)', 
          display: 'inline-block', 
          px: 1, 
          borderRadius: 1,
          fontWeight: 600,
          mt: 1
        }}>
          {params.value}
        </Typography>
      )
    },
    { 
      field: 'entry_weight', 
      headerName: 'Peso (Kg)', 
      width: 120,
      type: 'number',
      headerAlign: 'left',
      align: 'left',
      filterable: true,
      renderCell: (params) => params.value ? (
        <Typography variant="body2" sx={{ color: 'success.main', fontWeight: 600, mt: 1 }}>
          {params.value}
        </Typography>
      ) : '-'
    },
    { 
      field: 'sex', 
      headerName: 'Sexo', 
      width: 100,
      filterable: true,
      renderCell: (params) => (
        <Chip 
          label={params.value === 'M' ? 'Macho' : params.value === 'H' ? 'Hembra' : params.value || '-'} 
          size="small" 
          sx={{ fontSize: '0.7rem' }}
        />
      )
    },
    { 
      field: 'entry_date', 
      headerName: 'Fecha Ingreso', 
      width: 140, 
      filterable: true,
      renderCell: (params) => {
        if (!params.value) return '-';
        try {
          const [year, month] = params.value.split('-');
          return `${month}/${year}`;
        } catch (e) {
          return params.value;
        }
      }
    }
  ];

  // Definir la toolbar como un subcomponente estable
  const CustomToolbar = React.useMemo(() => {
    return () => (
      <GridToolbarContainer sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <GridToolbarFilterButton />
          <GridToolbarExport />
          <Button 
            size="small" 
            startIcon={<PictureAsPdfIcon sx={{ color: 'error.main' }} />} 
            onClick={exportToPdf}
            sx={{ fontWeight: 600 }}
          >
            PDF
          </Button>
          <Button 
            size="small" 
            startIcon={<TextSnippetIcon sx={{ color: 'info.main' }} />} 
            onClick={exportToTxt}
            sx={{ fontWeight: 600 }}
          >
            TXT
          </Button>
        </Box>
        <GridToolbarQuickFilter 
          variant="outlined" 
          size="small" 
          sx={{ width: { xs: '100%', sm: 300 } }}
        />
      </GridToolbarContainer>
    );
  }, [caravans]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', mt: 0, px: { xs: 0, sm: 2, md: 4 }, display: 'flex', justifyContent: 'center' }}>
      <Card 
        variant="outlined" 
        elevation={0}
        sx={{ 
          borderRadius: 0, 
          width: '100%',
          maxWidth: '1600px', 
          boxShadow: 'none !important',
          backgroundColor: 'white',
          border: 'none', // Sin borde exterior
        }}
      >
        <CardContent sx={{ p: 0 }}>
          <Box sx={{ 
            p: 4, 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            flexWrap: 'wrap', 
            gap: 2,
            borderBottom: '1px solid',
            borderColor: 'divider'
          }}>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <ListAltIcon color="primary" /> Base de Datos Detallada
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Gestión centralizada con selección, filtros y exportación avanzada
              </Typography>
            </Box>
            
            <Stack direction="row" spacing={2}>
              <Button 
                variant="contained" 
                startIcon={<PictureAsPdfIcon />} 
                onClick={exportToPdf}
                size="small"
                sx={{ borderRadius: 0, bgcolor: 'error.main', '&:hover': { bgcolor: 'error.dark' }, px: 3, boxShadow: 'none' }}
              >
                Descargar PDF
              </Button>
              <Button 
                variant="outlined" 
                startIcon={<RefreshIcon />}
                onClick={fetchCaravans} 
                size="small"
                sx={{ borderRadius: 0, px: 3, border: '1px solid', borderColor: 'divider' }}
              >
                Actualizar
              </Button>
            </Stack>
          </Box>

          <Box sx={{ 
            height: 700, 
            width: '100%',
            '& .header-bold': { fontWeight: 'bold !important' },
            '& .MuiDataGrid-cell:focus': { outline: 'none !important' },
            '& .MuiDataGrid-columnHeader:focus': { outline: 'none !important' },
            '& .MuiDataGrid-columnHeader:focus-within': { outline: 'none !important' },
            '& .even-row': {
              backgroundColor: 'rgba(0, 0, 0, 0.02)',
            },
            '& .odd-row': {
              backgroundColor: '#ffffff',
            },
            // Deshabilitar TODOS los hovers
            '& .MuiDataGrid-row:hover': { 
              backgroundColor: 'unset !important',
            },
            '& .even-row:hover': {
              backgroundColor: 'rgba(0, 0, 0, 0.02) !important',
            },
            '& .odd-row:hover': {
              backgroundColor: '#ffffff !important',
            },
            '& .MuiDataGrid-columnHeader:hover': {
              backgroundColor: 'unset !important',
            },
            '& .MuiDataGrid-cell:hover': {
              backgroundColor: 'unset !important',
            },
            '& .MuiDataGrid-row': {
              boxShadow: 'none !important'
            },
            border: 'none'
          }}>
            <DataGrid
              rows={caravans}
              columns={columns}
              slots={{ 
                toolbar: CustomToolbar
              }}
              slotProps={{
                toolbar: {
                  showQuickFilter: true,
                },
              }}
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{
                pagination: { 
                  paginationModel: { pageSize: 25 },
                },
              }}
              checkboxSelection
              disableRowSelectionOnClick={false}
              getRowClassName={(params) => 
                params.indexRelativeToCurrentPage % 2 === 0 ? 'even-row' : 'odd-row'
              }
              sx={{ 
                border: 'none',
                borderRadius: 0,
                width: '100%',
                '& .MuiDataGrid-main': {
                  border: 'none',
                },
                '& .MuiDataGrid-footerContainer': { 
                  border: 'none',
                  minHeight: 52
                },
                '& .MuiDataGrid-columnHeaders': { 
                  bgcolor: 'rgba(26, 115, 232, 0.03)',
                  border: 'none',
                },
                '& .MuiDataGrid-columnHeaderTitle': {
                  fontWeight: 700,
                  color: 'primary.dark'
                },
                '& .MuiDataGrid-cell': {
                  border: 'none',
                },
                '& .MuiDataGrid-columnSeparator': {
                  display: 'none',
                },
                '& .MuiDataGrid-virtualScroller': {
                  border: 'none',
                }
              }}
            />
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default CaravanRecords;
