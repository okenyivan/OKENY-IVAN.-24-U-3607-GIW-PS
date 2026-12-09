
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'http://localhost/pharmacy_api/suppliers.php';

type Supplier = {
  id: number;
  name: string;
  company: string;
  phone: string;
  email: string | null;
  address: string | null;
};

export default function SuppliersScreen() {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  const showMessage = (title: string, message: string) => {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const loadSuppliers = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(API_URL);
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not load suppliers.');
      }

      setSuppliers(result.suppliers || []);
    } catch (error) {
      showMessage(
        'Error',
        error instanceof Error
          ? error.message
          : 'Could not load suppliers.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSuppliers();
    }, [loadSuppliers])
  );

  const clearForm = () => {
    setName('');
    setCompany('');
    setPhone('');
    setEmail('');
    setAddress('');
  };

  const saveSupplier = async () => {
    const cleanName = name.trim();
    const cleanCompany = company.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanAddress = address.trim();

    if (!cleanName || !cleanCompany || !cleanPhone) {
      showMessage(
        'Missing Information',
        'Please enter the contact name, company, and phone number.'
      );
      return;
    }

    if (
      cleanEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      showMessage('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    if (saving) return;

    setSaving(true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: cleanName,
          company: cleanCompany,
          phone: cleanPhone,
          email: cleanEmail || null,
          address: cleanAddress || null,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Could not save supplier.');
      }

      clearForm();

      await loadSuppliers();

      showMessage('Success', 'Supplier saved successfully!');
    } catch (error) {
      showMessage(
        'Error',
        error instanceof Error
          ? error.message
          : 'Could not save supplier.'
      );
    } finally {
      setSaving(false);
    }
  };

  const deleteSupplier = (id: number) => {
    showMessage(
      'Not Available',
      'Supplier deletion has not yet been connected to the database.'
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.navigate('/dashboard' as any)}
      >
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Suppliers</Text>
      <Text style={styles.subtitle}>
        Keep records of your medicine suppliers
      </Text>

      <View style={styles.form}>
        <Text style={styles.sectionTitle}>Add Supplier</Text>

        <Text style={styles.label}>Contact Person *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter full name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Company Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter company name"
          value={company}
          onChangeText={setCompany}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Phone Number *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter phone number"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter email (optional)"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <Text style={styles.label}>Address</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter supplier address (optional)"
          value={address}
          onChangeText={setAddress}
        />

        <TouchableOpacity
          style={[styles.button, saving && styles.disabledButton]}
          onPress={saveSupplier}
          disabled={saving}
        >
          <Text style={styles.buttonText}>
            {saving ? 'SAVING...' : 'SAVE SUPPLIER'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>
          Saved Suppliers ({suppliers.length})
        </Text>

        <TouchableOpacity onPress={loadSuppliers} disabled={loading}>
          <Text style={styles.refreshText}>
            {loading ? 'Loading...' : 'Refresh'}
          </Text>
        </TouchableOpacity>
      </View>

      {suppliers.length === 0 ? (
        <Text style={styles.emptyText}>
          {loading ? 'Loading suppliers...' : 'No suppliers added yet.'}
        </Text>
      ) : (
        suppliers.map((supplier) => (
          <View key={supplier.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.supplierInfo}>
                <Text style={styles.supplierName}>
                  {supplier.company}
                </Text>

                <Text style={styles.contactName}>
                  Contact: {supplier.name}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => deleteSupplier(supplier.id)}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${supplier.company}`}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.detail}>
              Phone: {supplier.phone}
            </Text>

            {supplier.email ? (
              <Text style={styles.detail}>
                Email: {supplier.email}
              </Text>
            ) : null}

            {supplier.address ? (
              <Text style={styles.detail}>
                Address: {supplier.address}
              </Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FA',
  },
  content: {
    padding: 20,
    paddingTop: 45,
    paddingBottom: 35,
  },
  backButton: {
    paddingVertical: 10,
    marginBottom: 15,
    alignSelf: 'flex-start',
  },
  backText: {
    color: '#087F8C',
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#087F8C',
  },
  subtitle: {
    color: '#667085',
    marginTop: 7,
    marginBottom: 20,
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    marginBottom: 25,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#243447',
    marginBottom: 15,
    marginTop: 5,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#344054',
    marginBottom: 7,
  },
  input: {
    height: 49,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 15,
    backgroundColor: '#FFFFFF',
  },
  button: {
    backgroundColor: '#087F8C',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#667085',
    marginVertical: 10,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshText: {
    color: '#087F8C',
    fontWeight: '600',
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  supplierInfo: {
    flex: 1,
    marginRight: 10,
  },
  supplierName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#243447',
  },
  contactName: {
    color: '#667085',
    marginTop: 5,
  },
  detail: {
    color: '#344054',
    marginTop: 6,
    fontSize: 14,
  },
  deleteText: {
    color: '#D92D20',
    fontWeight: '600',
  },
});
