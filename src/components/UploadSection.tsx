import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  CircularProgress, 
  LinearProgress,
  Card, 
  CardActionArea,
  Avatar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Tabs,
  Tab,
  Alert,
  Tooltip,
  Divider,
  IconButton
} from '@mui/material';
import { 
  CloudUpload as CloudUploadIcon, 
  CheckCircle as CheckCircleIcon, 
  Error as ErrorIcon, 
  InsertDriveFile as InsertDriveFileIcon,
  Link as LinkIcon,
  CloudSync as CloudSyncIcon,
  Info as InfoIcon,
  TableChart as TableChartIcon,
  Storage as StorageIcon,
  ArrowForward as ArrowForwardIcon,
  ArrowBack as ArrowBackIcon,
  Help as HelpIcon,
  Check as CheckIcon,
  Warning as WarningIcon
} from '@mui/icons-material';
import { styled, alpha } from '@mui/material/styles';
import { useGoogleDrive } from '../hooks/useGoogleDrive';

interface FieldMapping {
  [alias: string]: string;
}

interface DataValue {
  value: string;
  confidence: number;
}

interface TableResult {
  table_id: number;
  row_count: number;
  column_count: number;
  headers: string[];
  rows: Record<string, DataValue>[];
  field_mapping: FieldMapping;
  unresolved_headers: string[];
  mapped_rows: Record<string, DataValue>[];
}

interface UploadResponse {
  status: string;
  document_info: {
    pages: number;
    model_id: string;
  };
  data: TableResult[];
}

type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

const ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/tiff',
  'application/pdf',
];

const ACCEPTED_EXTENSIONS = '.pdf,.png,.jpg,.jpeg,.tiff';

const DropZone = styled(Paper, {
  shouldForwardProp: (prop) => prop !== 'isDragOver' && prop !== 'status',
})<{ isDragOver?: boolean; status?: UploadStatus }>(({ theme, isDragOver, status }) => ({
  height: '100%',
  minHeight: status === 'success' ? 450 : 400,
  padding: theme.spacing(status === 'success' ? 4 : 8),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  textAlign: 'center',
  position: 'relative',
  border: status === 'success' ? '1px solid #dadce0' : '2px dashed',
  borderColor: isDragOver 
    ? theme.palette.primary.main 
    : status === 'error' 
      ? theme.palette.error.light 
      : status === 'success'
        ? '#dadce0'
        : theme.palette.divider,
  backgroundColor: isDragOver 
    ? alpha(theme.palette.primary.main, 0.02) 
    : theme.palette.background.paper,
  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  cursor: status === 'idle' || status === 'error' ? 'pointer' : 'default',
  borderRadius: 24,
  boxShadow: 'none',
  '&:hover': {
    borderColor: status === 'idle' || status === 'error' ? theme.palette.primary.main : undefined,
    boxShadow: status === 'idle' || status === 'error' ? '0 1px 3px 0 rgba(60,64,67,.30), 0 4px 8px 3px rgba(60,64,67,.15)' : 'none',
  },
  transform: isDragOver ? 'scale(1.02)' : 'none',
}));

const IntegrationCard = styled(Card)(({ theme }) => ({
  borderRadius: 16,
  backgroundColor: theme.palette.background.paper,
  border: '1px solid #dadce0',
  boxShadow: 'none',
  '&:hover': {
    backgroundColor: '#f8f9fa',
    borderColor: '#dadce0',
    boxShadow: '0 1px 2px 0 rgba(60,64,67,.30), 0 1px 3px 1px rgba(60,64,67,.15)',
  },
}));

const UploadSection = () => {
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [ocrProvider, setOcrProvider] = useState<'azure' | 'google'>('azure');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { openPicker, disconnect, isConnected, isDriveLoading, driveError } = useGoogleDrive((file) => {
    handleFile(file);
  });

  const resetState = () => {
    setStatus('idle');
    setSelectedFile(null);
    setProgress(0);
    setResult(null);
    setErrorMessage('');
  };

  const isValidFile = (file: File): boolean => {
    return ACCEPTED_TYPES.includes(file.type) || file.name.endsWith('.tiff');
  };

  const handleFile = useCallback((file: File) => {
    if (!isValidFile(file)) {
      setErrorMessage(`Unsupported file type: ${file.type || file.name.split('.').pop()}. Use PDF, PNG, JPG, or TIFF.`);
      setStatus('error');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setErrorMessage('File exceeds the maximum size of 20MB.');
      setStatus('error');
      return;
    }

    setSelectedFile(file);
    setErrorMessage('');
    uploadFile(file);
  }, [ocrProvider]);

  const uploadFile = async (file: File) => {
    setStatus('uploading');
    setProgress(0);

    const formData = new FormData();
    formData.append('document', file);
    formData.append('target_model', 'caravans');
    formData.append('provider', ocrProvider);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + Math.random() * 8;
      });
    }, 1500);

    try {
      const response = await fetch('/api/test/azure-layout', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.error || `Server error: ${response.status}`);
      }

      const data: UploadResponse = await response.json();
      setProgress(100);
      setResult(data);
      setStatus('success');
    } catch (err) {
      clearInterval(progressInterval);
      setErrorMessage(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setStatus('error');
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      handleFile(acceptedFiles[0]);
    }
  }, [handleFile]);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleBrowseClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
    e.target.value = '';
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Box sx={{ width: '100%', mb: 8, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <Box 
        sx={{ 
          display: 'flex', 
          flexWrap: 'wrap', 
          gap: 4, 
          width: '100%',
          justifyContent: 'center',
          alignItems: status === 'success' ? 'flex-start' : 'center'
        }}
      >
        {/* Main Upload Area */}
        <Box 
          sx={{ 
            width: '100%',
            flex: {
              xs: '1 1 100%',
              lg: status === 'success' ? '1 1 calc(33.33% - 16px)' : '1 1 calc(75% - 16px)'
            },
            maxWidth: {
              lg: status === 'success' ? '33.33%' : '75%'
            }
          }}
        >
          <DropZone
            elevation={0}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={status === 'idle' || status === 'error' ? handleBrowseClick : undefined}
            isDragOver={isDragOver}
            status={status}
            sx={{ flexGrow: 1, width: '100%' }}
          >
            {status === 'success' && (
              <Tooltip title="Back to upload">
                <IconButton 
                  onClick={(e) => { e.stopPropagation(); resetState(); }}
                  sx={{ position: 'absolute', top: 16, left: 16, bgcolor: alpha('#1a73e8', 0.05), '&:hover': { bgcolor: alpha('#1a73e8', 0.1) } }}
                >
                  <ArrowBackIcon color="primary" />
                </IconButton>
              </Tooltip>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              onChange={handleFileChange}
              style={{ display: 'none' }}
              id="file-upload-input"
            />

            {/* Provider Selector */}
            {(status === 'idle' || status === 'error') && (
              <Box 
                sx={{ 
                  position: 'absolute', 
                  top: 16, 
                  right: 16, 
                  display: 'flex', 
                  gap: 1,
                  bgcolor: 'background.paper',
                  p: 0.5,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  zIndex: 2
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <Chip 
                  label="Azure" 
                  size="small" 
                  onClick={() => setOcrProvider('azure')}
                  color={ocrProvider === 'azure' ? 'primary' : 'default'}
                  variant={ocrProvider === 'azure' ? 'filled' : 'outlined'}
                  sx={{ fontSize: '0.65rem', height: 24 }}
                />
                {/* <Chip 
                  label="Google AI" 
                  size="small" 
                  onClick={() => setOcrProvider('google')}
                  color={ocrProvider === 'google' ? 'primary' : 'default'}
                  variant={ocrProvider === 'google' ? 'filled' : 'outlined'}
                  sx={{ fontSize: '0.65rem', height: 24 }}
                /> */}
              </Box>
            )}

            {/* IDLE State */}
            {(status === 'idle' && !isDragOver) && (
              <>
                <Avatar sx={{ bgcolor: alpha('#1a73e8', 0.08), color: 'primary.main', width: 80, height: 80, mb: 3 }}>
                  <InsertDriveFileIcon sx={{ fontSize: 40 }} />
                </Avatar>
                <Typography variant="h5" sx={{ mb: 1, color: 'text.primary', fontWeight: 500 }}>
                  Select a spreadsheet to upload
                </Typography>
                <Typography variant="body1" sx={{ mb: 4, color: 'text.secondary' }}>
                  or drag and drop it here
                </Typography>
                <Button 
                  variant="contained" 
                  disableElevation
                  onClick={(e) => { e.stopPropagation(); handleBrowseClick(); }}
                  sx={{ py: 1.5, px: 5, fontSize: '1rem' }}
                >
                  Browse Files
                </Button>
                <Typography variant="caption" sx={{ mt: 3, color: 'text.disabled', letterSpacing: 0.5 }}>
                  PDF, PNG, JPG, or TIFF (max 20MB)
                </Typography>
              </>
            )}

            {/* Drag Over State */}
            {isDragOver && (
              <>
                <Avatar sx={{ bgcolor: 'primary.main', color: 'white', width: 96, height: 96, mb: 3 }}>
                  <CloudUploadIcon sx={{ fontSize: 48 }} />
                </Avatar>
                <Typography variant="h4" sx={{ mb: 1, color: 'primary.main', fontWeight: 500 }}>
                  Ready to drop
                </Typography>
                <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                  Processing will start automatically
                </Typography>
              </>
            )}

            {/* Driving Loading State */}
            {isDriveLoading && (
              <>
                <Box sx={{ mb: 3 }}>
                  <CircularProgress size={64} thickness={4} />
                </Box>
                <Typography variant="h6" sx={{ mb: 1 }}>Syncing with Google Drive</Typography>
                <Typography variant="body2" color="text.secondary">Downloading your selection...</Typography>
              </>
            )}

            {/* Uploading State */}
            {status === 'uploading' && selectedFile && (
              <>
                <Box sx={{ position: 'relative', display: 'inline-flex', mb: 4 }}>
                  <CircularProgress variant="determinate" value={progress} size={100} thickness={5} />
                  <Box
                    sx={{
                      top: 0,
                      left: 0,
                      bottom: 0,
                      right: 0,
                      position: 'absolute',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Typography variant="h6" component="div" color="primary" fontWeight="bold">
                      {`${Math.round(progress)}%`}
                    </Typography>
                  </Box>
                </Box>
                <Typography variant="h5" sx={{ mb: 1 }}>Analyzing document</Typography>
                <Typography variant="body1" color="text.secondary">
                  {selectedFile.name}
                </Typography>
                <Box sx={{ mt: 3, width: '100%', maxWidth: 300 }}>
                  <LinearProgress variant="determinate" value={progress} sx={{ height: 6, borderRadius: 3 }} />
                </Box>
              </>
            )}

            {/* Success State - Sidebar Mode */}
            {status === 'success' && selectedFile && result && (
              <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <Avatar sx={{ bgcolor: alpha('#4caf50', 0.1), color: '#2e7d32', width: 80, height: 80 }}>
                  <CheckCircleIcon sx={{ fontSize: 48 }} />
                </Avatar>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 500, color: 'success.main', mb: 1 }}>File Processed</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                    {selectedFile.name}
                  </Typography>
                  <Typography variant="caption" color="text.disabled" sx={{ display: 'block' }}>
                    {result.data.length} tables extracted
                  </Typography>
                </Box>
                <Divider sx={{ width: '100%', my: 1 }} />
                <Button 
                  variant="outlined" 
                  fullWidth
                  onClick={(e) => { e.stopPropagation(); resetState(); }}
                  startIcon={<CloudUploadIcon />}
                  sx={{ borderRadius: 3 }}
                >
                  Upload New
                </Button>
                <Alert 
                  severity="success" 
                  icon={<CheckIcon fontSize="small" />}
                  sx={{ width: '100%', borderRadius: 3, bgcolor: alpha('#4caf50', 0.05), border: 'none', '& .MuiAlert-message': { fontSize: '0.75rem' } }}
                >
                  All data is ready for import to the inventory database.
                </Alert>
              </Box>
            )}

            {/* Error State */}
            {status === 'error' && (
              <>
                <Avatar sx={{ bgcolor: alpha('#d32f2f', 0.1), color: 'error.main', width: 80, height: 80, mb: 3 }}>
                  <ErrorIcon sx={{ fontSize: 48 }} />
                </Avatar>
                <Typography variant="h5" sx={{ mb: 1, fontWeight: 500 }}>Upload Failed</Typography>
                <Typography variant="body1" color="error" sx={{ mb: 4, maxWidth: 450 }}>
                  {errorMessage || driveError}
                </Typography>
                <Button 
                  variant="contained" 
                  color="error"
                  onClick={(e) => { e.stopPropagation(); resetState(); }}
                >
                  Try Again
                </Button>
              </>
            )}
          </DropZone>
        </Box>

        {/* Column 2: Results (Success) or Integration (Else) */}
        {status === 'success' && result && result.data.length > 0 ? (
          <Box 
            sx={{ 
              width: '100%',
              flex: {
                xs: '1 1 100%',
                lg: '1 1 calc(66.66% - 16px)'
              },
              maxWidth: {
                lg: '66.66%'
              }
            }}
          >
            <ResultsPanel data={result.data} ocrProvider={ocrProvider} />
          </Box>
        ) : status !== 'success' && (
          <Box 
            sx={{ 
              width: '100%',
              flex: {
                xs: '1 1 100%',
                lg: '1 1 calc(25% - 16px)'
              },
              maxWidth: {
                lg: '25%'
              }
            }}
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <IntegrationCard sx={{ position: 'relative', overflow: 'visible' }}>
                <CardActionArea 
                  onClick={() => (status === 'idle' || status === 'error') && !isDriveLoading ? openPicker() : undefined}
                  disabled={isDriveLoading}
                  sx={{ 
                    p: 3, 
                    display: 'flex', 
                    justifyContent: 'flex-start', 
                    gap: 3,
                    ...(isConnected && {
                      bgcolor: alpha('#1a73e8', 0.03),
                      '&:hover': { bgcolor: alpha('#1a73e8', 0.06) }
                    })
                  }}
                >
                  <Box sx={{ position: 'relative' }}>
                    <Avatar 
                      src="https://lh3.googleusercontent.com/aida-public/AB6AXuDepuxyOolNS-UbkNfx8KmzmxQbTeYnY3HtZXtjlXkAgXItjTw_YfJn_ivO5Ga5mN4w4nT8ioqPPhUNg1ZGQKPM0sfEO7TLpbN0f5nz4TexGKkfghSLrKME69amXG9ww4k9BzmRfFGqY6jZUJGdSvZTwPocyotouDyfX0cRk54Z_od5hhnSZEmOYEd9F5U4sL8rc-IcsIXnZvKR93h4IQoG597amfzdrtkcYQyWVBESTlfTvPVdoUgypHSJKYDLCU_tTm7JUDSzVB5r" 
                      sx={{ width: 44, height: 44, borderRadius: 1 }} 
                    />
                    {isConnected && (
                      <Avatar 
                        sx={{ 
                          position: 'absolute', 
                          top: -6, 
                          right: -6, 
                          width: 20, 
                          height: 20, 
                          bgcolor: 'primary.main',
                          border: '2px solid white',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.2)'
                        }}
                      >
                        <CheckIcon sx={{ fontSize: 13, color: 'white' }} />
                      </Avatar>
                    )}
                  </Box>
                  <Box sx={{ flexGrow: 1, pr: isConnected ? 4 : 0 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 1 }}>
                      Google Drive
                      {isConnected && (
                        <Chip 
                          label="Connected" 
                          size="small" 
                          color="primary" 
                          variant="filled"
                          sx={{ height: 16, fontSize: '0.6rem', fontWeight: 800, borderRadius: 1 }}
                        />
                      )}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {isConnected ? 'Session active' : 'Import from your workspace'}
                    </Typography>
                  </Box>
                </CardActionArea>
                {isConnected && (
                  <Tooltip title="Disconnect account">
                    <IconButton 
                      size="small"
                      onClick={(e) => { e.stopPropagation(); disconnect(); }}
                      sx={{ 
                        position: 'absolute', 
                        right: 12, 
                        top: '50%', 
                        transform: 'translateY(-50%)',
                        color: 'text.secondary',
                        '&:hover': { color: 'error.main', bgcolor: alpha('#d32f2f', 0.05) },
                        zIndex: 2,
                        transition: 'all 0.2s'
                      }}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '20px' }}>logout</span>
                    </IconButton>
                  </Tooltip>
                )}
              </IntegrationCard>

              <IntegrationCard>
                <CardActionArea sx={{ p: 3, display: 'flex', justifyContent: 'flex-start', gap: 3 }}>
                  <Avatar sx={{ bgcolor: alpha('#1a73e8', 0.05), color: '#1a73e8', width: 44, height: 44, borderRadius: 2 }}>
                    <LinkIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1">Direct URL</Typography>
                    <Typography variant="body2" color="text.secondary">Fetch from a public link</Typography>
                  </Box>
                </CardActionArea>
              </IntegrationCard>

              <IntegrationCard>
                <CardActionArea sx={{ p: 3, display: 'flex', justifyContent: 'flex-start', gap: 3 }}>
                  <Avatar sx={{ bgcolor: alpha('#1a73e8', 0.05), color: '#1a73e8', width: 44, height: 44, borderRadius: 2 }}>
                    <CloudSyncIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1">SharePoint</Typography>
                    <Typography variant="body2" color="text.secondary">Connect enterprise repo</Typography>
                  </Box>
                </CardActionArea>
              </IntegrationCard>

              <Box>
                <Alert 
                  severity="info" 
                  icon={<InfoIcon fontSize="small" />}
                  sx={{ 
                    borderRadius: 4, 
                    bgcolor: alpha('#1a73e8', 0.04), 
                    border: '1px solid',
                    borderColor: alpha('#1a73e8', 0.1),
                    '& .MuiAlert-message': { fontSize: '0.8rem', color: 'text.secondary', py: 1 } 
                  }}
                >
                  Ensure all spreadsheets contain a header row.
                </Alert>
              </Box>
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
};

/* ─── Results Panel ─── */

interface ImportResult {
  imported: number;
  skipped: number;
  errors: { row: number; reason: string }[];
}

interface ResultsPanelProps {
  data: TableResult[];
  ocrProvider: 'azure' | 'google';
}

const ResultsPanel = ({ data, ocrProvider }: ResultsPanelProps) => {
  const [activeTab, setActiveTab] = useState(0);
  const [importStatus, setImportStatus] = useState<'idle' | 'importing' | 'done' | 'error'>('idle');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState('');
  const table = data[activeTab];

  if (!table) return null;

  const mappedHeaders = Object.values(table.field_mapping);
  const allDbFields = [...new Set(mappedHeaders)];

  const handleImport = async () => {
    setImportStatus('importing');
    setImportError('');

    try {
      // Clean rows to send only values to the DB import endpoint
      const cleanedRows = table.mapped_rows.map(row => {
        const cleaned: Record<string, string> = {};
        Object.entries(row).forEach(([key, data]) => {
          cleaned[key] = data.value;
        });
        return cleaned;
      });

      const response = await fetch('/api/caravans/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: cleanedRows }),
      });

      const result = await response.json();

      if (result.data) {
        setImportResult(result.data);
        setImportStatus('done');
      } else {
        throw new Error(result.error || 'Import failed');
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Import failed');
      setImportStatus('error');
    }
  };

  return (
    <Box sx={{ width: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <Box sx={{ px: 2, py: 1, borderBottom: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ bgcolor: alpha('#1a73e8', 0.1), color: 'primary.main', width: 32, height: 32 }}>
            <TableChartIcon sx={{ fontSize: 18 }} />
          </Avatar>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Extracted Data</Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" color="text.secondary">{table.mapped_rows.length} rows</Typography>
              <Chip 
                label={ocrProvider === 'azure' ? 'Azure Engine' : 'Google AI Engine'} 
                size="small" 
                sx={{ height: 16, fontSize: '0.6rem', bgcolor: alpha(ocrProvider === 'azure' ? '#0078d4' : '#4285f4', 0.1), color: ocrProvider === 'azure' ? '#0078d4' : '#4285f4', borderColor: 'transparent' }} 
              />
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {importStatus === 'done' && importResult && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'success.main' }}>
              <CheckCircleIcon sx={{ fontSize: 16 }} />
              <Typography variant="caption" fontWeight="bold">{importResult.imported} imported</Typography>
            </Box>
          )}
          
          <Button
            variant="contained"
            disableElevation
            onClick={handleImport}
            disabled={importStatus === 'importing' || importStatus === 'done'}
            startIcon={importStatus === 'importing' ? <CircularProgress size={14} color="inherit" /> : importStatus === 'done' ? <CheckIcon /> : <StorageIcon />}
            color={importStatus === 'done' ? 'success' : 'primary'}
            size="small"
            sx={{ borderRadius: 2, textTransform: 'none', fontSize: '0.75rem' }}
          >
            {importStatus === 'importing' ? 'Importing...' : importStatus === 'done' ? 'Success' : 'Import to DB'}
          </Button>

          {data.length > 1 && (
            <Tabs 
              value={activeTab} 
              onChange={(_, v) => setActiveTab(v)}
              sx={{ minHeight: 32, '& .MuiTab-root': { minHeight: 32, py: 0, textTransform: 'none', fontSize: '0.75rem' } }}
            >
              {data.map((_, i) => (
                <Tab key={i} label={`T${i + 1}`} />
              ))}
            </Tabs>
          )}
        </Box>
      </Box>

      {/* Field Mapping Summary */}
      <Box sx={{ px: 2, mb: 3 }}>
        <Typography variant="caption" color="text.secondary" fontWeight="bold" sx={{ textTransform: 'uppercase', display: 'block', mb: 1, letterSpacing: 0.5 }}>
          Auto-Detected Mapping
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {Object.entries(table.field_mapping).map(([alias, field]) => (
            <Chip 
              key={alias}
              variant="outlined"
              size="small"
              sx={{ borderRadius: 1.5, height: 24, '& .MuiChip-label': { display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.65rem' } }}
              label={
                <>
                  <Typography variant="caption" sx={{ fontSize: 'inherit' }}>{alias}</Typography>
                  <ArrowForwardIcon sx={{ fontSize: 10, color: 'primary.main' }} />
                  <Typography variant="caption" sx={{ fontSize: 'inherit', fontWeight: 'bold' }}>{field}</Typography>
                </>
              }
            />
          ))}
        </Box>
      </Box>

      {/* Data Table */}
      <TableContainer sx={{ maxHeight: 500, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold', bgcolor: 'background.default', width: 40, fontSize: '0.75rem' }}>#</TableCell>
              {allDbFields.map((field) => (
                <TableCell key={field} sx={{ fontWeight: 'bold', color: 'text.primary', bgcolor: 'background.default', fontSize: '0.75rem' }}>
                  {field.toUpperCase()}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {table.mapped_rows.map((row, rowIdx) => (
              <TableRow key={rowIdx} hover>
                <TableCell sx={{ color: 'text.secondary', fontFamily: 'monospace', fontSize: '0.7rem' }}>{rowIdx + 1}</TableCell>
                {allDbFields.map((field) => {
                  const data = row[field];
                  const hasWaring = data && data.confidence < 0.85;
                  const hasCritical = data && data.confidence < 0.60;

                  return (
                    <TableCell 
                      key={field} 
                      sx={{ 
                        fontSize: '0.75rem',
                        color: hasCritical ? 'error.main' : hasWaring ? 'warning.main' : 'inherit',
                        fontWeight: (hasWaring || hasCritical) ? 'bold' : 'normal',
                        bgcolor: hasCritical ? alpha('#d32f2f', 0.02) : hasWaring ? alpha('#ed6c02', 0.02) : 'transparent',
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {data?.value || '—'}
                        {data && data.confidence < 0.95 && (
                          <Tooltip title={`Confidence: ${(data.confidence * 100).toFixed(1)}%`}>
                            {hasCritical ? (
                              <ErrorIcon sx={{ fontSize: 12 }} color="error" />
                            ) : (
                              <WarningIcon sx={{ fontSize: 12 }} color="warning" />
                            )}
                          </Tooltip>
                        )}
                      </Box>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Footer */}
      <Box sx={{ px: 2, py: 1.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="caption" color="text.secondary">
          {allDbFields.length} fields mapped • {table.column_count} source columns
        </Typography>
      </Box>
    </Box>
  );
};

export default UploadSection;
