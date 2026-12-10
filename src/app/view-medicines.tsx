
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'http://localhost/pharmacy_api/medicines.php';

type Medicine = {
  id: number;
  name: string;
  category: string | null;
  price: number | string;
  quantity: number | string;
  expiry_date: string | null;
};

export default function ViewMedicinesScreen() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadMedicines = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok || result.success !== true) {
        throw new Error(result.message || 'Could not load medicines.');
      }

      setMedicines(
        Array.isArray(result.medicines) ? result.medicines : []
      );
    } catch {
      Alert.alert(
        'Connection Error',
        'Could not load medicines from MySQL. Check that Apache is running and the API address is correct.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMedicines();
    }, [loadMedicines])
  );

  const deleteMedicine = (id: number) => {
    Alert.alert(
      'Delete Medicine',
      'This medicine will be removed from the database. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Delete Not Available Yet',
              'The PHP medicines API currently supports viewing and adding medicines only. We will add database deletion next.'
            );
          },
        },
      ]
    );
  };

  const getExpiryStatus = (expiryDate: string | null) => {
    if (!expiryDate) {
      return { label: 'Expiry date not recorded', type: 'unknown' };
    }

    const expiry = new Date(`${expiryDate.slice(0, 10)}T00:00:00`);

    if (Number.isNaN(expiry.getTime())) {
      return { label: 'Invalid expiry date', type: 'unknown' };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const daysRemaining = Math.floor(
      (expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysRemaining < 0) {
      return { label: 'EXPIRED — DO NOT SELL', type: 'expired' };
    }

    if (daysRemaining <= 30) {
      return { label: 'Expiring within 30 days', type: 'expiring' };
    }

    return { label: 'Within expiry date', type: 'safe' };
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace('/dashboard' as any)}
      >
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Saved Medicines</Text>
      <Text style={styles.subtitle}>
        Medicines currently recorded in your pharmacy database
      </Text>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/medicines' as any)}
      >
        <Text style={styles.addButtonText}>+ Add New Medicine</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator size="large" color="#087F8C" />
          <Text style={styles.emptyText}>Loading medicines...</Text>
        </View>
      ) : medicines.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>💊</Text>
          <Text style={styles.emptyTitle}>No medicines yet</Text>
          <Text style={styles.emptyText}>
            Add a medicine to see it listed here.
          </Text>
        </View>
      ) : (
        medicines.map((medicine) => {
          const expiryStatus = getExpiryStatus(medicine.expiry_date);
          const quantity = Number(medicine.quantity) || 0;
          const price = Number(medicine.price) || 0;

          return (
            <View key={medicine.id} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.medicineInfo}>
                  <Text style={styles.medicineName}>{medicine.name}</Text>
                  <Text style={styles.category}>
                    {medicine.category || 'Uncategorised'}
                  </Text>
                </View>

                <TouchableOpacity
                  disabled={deletingId === medicine.id}
                  onPress={() => deleteMedicine(medicine.id)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.details}>
                <Text style={styles.detailText}>
                  Unit price: UGX {price.toLocaleString('en-UG')}
                </Text>
                <Text style={styles.detailText}>
                  Available quantity: {quantity.toLocaleString()}
                </Text>
                <Text style={styles.detailText}>
                  Expiry date: {medicine.expiry_date || 'Not recorded'}
                </Text>
              </View>

              {quantity <= 10 && (
                <Text style={styles.lowStock}>
                  {quantity <= 0
                    ? 'OUT OF STOCK — Do not sell'
                    : 'LOW STOCK — Check inventory'}
                </Text>
              )}

              <Text
                style={[
                  styles.expiryStatus,
                  expiryStatus.type === 'expired' && styles.expired,
                  expiryStatus.type === 'expiring' && styles.expiring,
                  expiryStatus.type === 'safe' && styles.safe,
                  expiryStatus.type === 'unknown' && styles.unknown,
                ]}
              >
                {expiryStatus.label}
              </Text>
            </View>
          );
        })
      )}

      {!loading && (
        <TouchableOpacity style={styles.refreshButton} onPress={loadMedicines}>
          <Text style={styles.refreshText}>Refresh Medicines</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FA' },
  content: { padding: 20, paddingTop: 45, paddingBottom: 35 },
  backButton: {
    paddingVertical: 10,
    marginBottom: 15,
    alignSelf: 'flex-start',
  },
  backText: { color: '#087F8C', fontSize: 15, fontWeight: '600' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#087F8C' },
  subtitle: { color: '#667085', marginTop: 7, marginBottom: 20 },
  addButton: {
    backgroundColor: '#087F8C',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 18,
  },
  addButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 30,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyIcon: { fontSize: 42, marginBottom: 10 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#344054' },
  emptyText: { color: '#667085', marginTop: 8, textAlign: 'center' },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 10,
    marginBottom: 14,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  medicineInfo: { flex: 1, marginRight: 10 },
  medicineName: { fontSize: 18, fontWeight: 'bold', color: '#243447' },
  category: { color: '#667085', marginTop: 4 },
  deleteText: { color: '#D92D20', fontWeight: '600' },
  details: {
    borderTopWidth: 1,
    borderTopColor: '#EAECF0',
    marginTop: 13,
    paddingTop: 12,
    gap: 7,
  },
  detailText: { color: '#344054', fontSize: 14 },
  lowStock: {
    color: '#B54708',
    backgroundColor: '#FEF0C7',
    padding: 8,
    borderRadius: 6,
    marginTop: 12,
    fontSize: 12,
    fontWeight: '600',
  },
  expiryStatus: {
    padding: 8,
    borderRadius: 6,
    marginTop: 10,
    fontSize: 12,
    fontWeight: 'bold',
  },
  expired: { color: '#B42318', backgroundColor: '#FEE4E2' },
  expiring: { color: '#B54708', backgroundColor: '#FEF0C7' },
  safe: { color: '#027A48', backgroundColor: '#D1FADF' },
  unknown: { color: '#475467', backgroundColor: '#EAECF0' },
  refreshButton: {
    padding: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  refreshText: { color: '#087F8C', fontWeight: '600' },
});
