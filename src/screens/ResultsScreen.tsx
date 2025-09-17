import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
  SafeAreaView,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import * as FileSystem from 'expo-file-system';

import { MeasurementData, MeasurementResult } from '../types/measurement';
import { exportToCSV, exportToJSON } from '../utils/export';

interface RouteParams {
  measurementData: MeasurementData;
}

const ResultsScreen: React.FC = () => {
  const route = useRoute();
  // const navigation = useNavigation();
  const { measurementData } = route.params as RouteParams;
  
  const [isExporting, setIsExporting] = useState(false);

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const csvContent = exportToCSV(measurementData);
      const fileName = `measurements_${measurementData.id}.csv`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, csvContent);
      
      await Share.share({
        url: fileUri,
        title: 'Body Measurement Data (CSV)',
        message: 'Body measurement data exported as CSV',
      });
    } catch (error) {
      console.error('Error exporting CSV:', error);
      Alert.alert('Export Error', 'Failed to export CSV file');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJSON = async () => {
    setIsExporting(true);
    try {
      const jsonContent = exportToJSON(measurementData);
      const fileName = `measurements_${measurementData.id}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, jsonContent);
      
      await Share.share({
        url: fileUri,
        title: 'Body Measurement Data (JSON)',
        message: 'Body measurement data exported as JSON',
      });
    } catch (error) {
      console.error('Error exporting JSON:', error);
      Alert.alert('Export Error', 'Failed to export JSON file');
    } finally {
      setIsExporting(false);
    }
  };

  const handleValidateMeasurements = () => {
    Alert.alert(
      'Validation Mode',
      'Validation mode allows you to compare AR measurements with ground-truth tape measurements. This helps improve accuracy and tune correction factors.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start Validation', onPress: () => {
          // Navigate to validation screen or show validation UI
          console.log('Starting validation mode');
        }}
      ]
    );
  };

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return '#4CAF50';
    if (confidence >= 0.6) return '#FF9800';
    return '#F44336';
  };

  const getConfidenceText = (confidence: number): string => {
    if (confidence >= 0.8) return 'High';
    if (confidence >= 0.6) return 'Medium';
    return 'Low';
  };

  const renderMeasurementRow = (measurement: MeasurementResult) => (
    <View key={measurement.name} style={styles.measurementRow}>
      <View style={styles.measurementInfo}>
        <Text style={styles.measurementName}>
          {formatMeasurementName(measurement.name)}
        </Text>
        <Text style={styles.measurementMethod}>
          {measurement.method} • {measurement.notes || 'No notes'}
        </Text>
      </View>
      <View style={styles.measurementValue}>
        <Text style={styles.measurementValueText}>
          {measurement.value.toFixed(1)} cm
        </Text>
        <View style={[
          styles.confidenceBadge,
          { backgroundColor: getConfidenceColor(measurement.confidence) }
        ]}>
          <Text style={styles.confidenceText}>
            {getConfidenceText(measurement.confidence)}
          </Text>
        </View>
      </View>
    </View>
  );

  const formatMeasurementName = (name: string): string => {
    return name
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const renderScanSummary = () => (
    <View style={styles.summaryCard}>
      <Text style={styles.summaryTitle}>Scan Summary</Text>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Scan ID:</Text>
        <Text style={styles.summaryValue}>{measurementData.id}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Timestamp:</Text>
        <Text style={styles.summaryValue}>
          {new Date(measurementData.timestamp).toLocaleString()}
        </Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Device:</Text>
        <Text style={styles.summaryValue}>{measurementData.deviceModel}</Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Scan Angles:</Text>
        <Text style={styles.summaryValue}>
          {measurementData.scanAngles.map(scan => scan.angle).join(', ')}
        </Text>
      </View>
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>Total Measurements:</Text>
        <Text style={styles.summaryValue}>{measurementData.measurements.length}</Text>
      </View>
    </View>
  );

  const renderValidationInfo = () => {
    if (!measurementData.validationData) return null;

    const { errorMetrics } = measurementData.validationData;
    if (!errorMetrics) return null;

    return (
      <View style={styles.validationCard}>
        <Text style={styles.validationTitle}>Validation Results</Text>
        <View style={styles.validationMetrics}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Mean Absolute Error:</Text>
            <Text style={styles.metricValue}>{errorMetrics.mae.toFixed(2)} cm</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Root Mean Square Error:</Text>
            <Text style={styles.metricValue}>{errorMetrics.rmse.toFixed(2)} cm</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Bias:</Text>
            <Text style={styles.metricValue}>{errorMetrics.bias.toFixed(2)} cm</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Within 1cm:</Text>
            <Text style={styles.metricValue}>{(errorMetrics.within1cm * 100).toFixed(1)}%</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Within 2cm:</Text>
            <Text style={styles.metricValue}>{(errorMetrics.within2cm * 100).toFixed(1)}%</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {renderScanSummary()}
        {renderValidationInfo()}
        
        <View style={styles.measurementsCard}>
          <Text style={styles.measurementsTitle}>Body Measurements</Text>
          {measurementData.measurements.map(renderMeasurementRow)}
        </View>

        <View style={styles.accuracyNote}>
          <Text style={styles.accuracyNoteTitle}>Accuracy Note</Text>
          <Text style={styles.accuracyNoteText}>
            These measurements are derived from AR depth sensors and pose estimation. 
            For tailoring-grade accuracy, validation against ground-truth measurements 
            and correction factor tuning is recommended.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.actionBar}>
        <TouchableOpacity
          style={[styles.actionButton, styles.exportButton]}
          onPress={handleExportCSV}
          disabled={isExporting}
        >
          <Text style={styles.actionButtonText}>
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.exportButton]}
          onPress={handleExportJSON}
          disabled={isExporting}
        >
          <Text style={styles.actionButtonText}>
            {isExporting ? 'Exporting...' : 'Export JSON'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.validateButton]}
          onPress={handleValidateMeasurements}
        >
          <Text style={styles.actionButtonText}>Validate</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  validationCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  validationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    color: '#333',
  },
  validationMetrics: {
    gap: 8,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  metricValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  measurementsCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  measurementsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  measurementRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  measurementInfo: {
    flex: 1,
    marginRight: 16,
  },
  measurementName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  measurementMethod: {
    fontSize: 12,
    color: '#666',
  },
  measurementValue: {
    alignItems: 'flex-end',
  },
  measurementValueText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  confidenceBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  confidenceText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
  },
  accuracyNote: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  accuracyNoteTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#856404',
    marginBottom: 8,
  },
  accuracyNoteText: {
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
  },
  actionBar: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  exportButton: {
    backgroundColor: '#2196F3',
  },
  validateButton: {
    backgroundColor: '#4CAF50',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default ResultsScreen;
