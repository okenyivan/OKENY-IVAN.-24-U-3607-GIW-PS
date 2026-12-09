
import AsyncStorage from '@react-native-async-storage/async-storage';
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

type Customer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
};

const STORAGE_KEY = 'pharmacyCustomers';

export default function CustomersScreen() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];

      if (!Array.isArray(parsed)) {
        throw new Error('Invalid customer data');
      }

      setCustomers(parsed as Customer[]);
    } catch {
      Alert.alert('Error', 'Could not load customers.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [loadCustomers])
  );

  const clearForm = () => {
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
  };

  const saveCustomer = async () => {
    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanAddress = address.trim();

    if (!cleanName || !cleanPhone) {
      Alert.alert(
        'Missing Information',
        'Please enter the customer name and phone number.'
      );
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    if (saving) return;
    setSaving(true);

    try {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      const latest: Customer[] = saved ? JSON.parse(saved) : [];

      const duplicate = latest.some(
        (customer) =>
          customer.phone.trim().replace(/\s+/g, '') ===
          cleanPhone.replace(/\s+/g, '')
      );

      if (duplicate) {
        setCustomers(latest);
        Alert.alert(
          'Customer Already Exists',
          'A customer with this phone number is already saved.'
        );
        return;
      }

      const newCustomer: Customer = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        address: cleanAddress,
      };

      const updated = [...latest, newCustomer];

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      setCustomers(updated);
      clearForm();

      Alert.alert('Success', 'Customer saved successfully!');
    } catch {
      Alert.alert('Error', 'Could not save the customer.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCustomer = (id: string) => {
    Alert.alert('Delete Customer', 'Do you want to delete this customer?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const saved = await AsyncStorage.getItem(STORAGE_KEY);
            const latest: Customer[] = saved ? JSON.parse(saved) : [];
            const updated = latest.filter(
              (customer) => customer.id !== id
            );

            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            setCustomers(updated);
          } catch {
            Alert.alert('Error', 'Could not delete the customer.');
          }
        },
      },
    ]);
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

      <Text style={styles.title}>Customers</Text>
      <Text style={styles.subtitle}>
        Manage your pharmacy customer records
      </Text>

      <View style={styles.form}>
        <Text style={styles.sectionTitle}>Add Customer</Text>

        <Text style={styles.label}>Full Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter customer name"
          value={name}
          onChangeText={setName}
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
          placeholder="Enter address (optional)"
          value={address}
          onChangeText={setAddress}
        />

        <TouchableOpacity
          style={[styles.button, saving && styles.disabledButton]}
          onPress={saveCustomer}
          disabled={saving}
        >
          <Text style={styles.buttonText}>
            {saving ? 'SAVING...' : 'SAVE CUSTOMER'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>
        Saved Customers ({customers.length})
      </Text>

      {customers.length === 0 ? (
        <Text style={styles.emptyText}>No customers added yet.</Text>
      ) : (
        customers.map((customer) => (
          <View key={customer.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.customerName}>{customer.name}</Text>

              <TouchableOpacity
                onPress={() => deleteCustomer(customer.id)}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${customer.name}`}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.detail}>Phone: {customer.phone}</Text>

            {customer.email ? (
              <Text style={styles.detail}>Email: {customer.email}</Text>
            ) : null}

            {customer.address ? (
              <Text style={styles.detail}>Address: {customer.address}</Text>
            ) : null}
          </View>
        ))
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
  disabledButton: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: 'bold' },
  emptyText: { color: '#667085', marginVertical: 10 },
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
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: {
    flex: 1,
    marginRight: 10,
    fontSize: 17,
    fontWeight: 'bold',
    color: '#243447',
  },
  detail: { color: '#344054', marginTop: 6, fontSize: 14 },
  deleteText: { color: '#D92D20', fontWeight: '600' },
});
