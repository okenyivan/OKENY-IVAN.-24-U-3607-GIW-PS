import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'http://localhost/pharmacy_api/medicines.php';

export default function MedicinesScreen() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('');

  const showMessage = (text: string, type: 'success' | 'error') => {
    setMessage(text);
    setMessageType(type);
  };

  const clearForm = () => {
    setName('');
    setCategory('');
    setPrice('');
    setQuantity('');
    setExpiryDate('');
  };

  const saveMedicine = async () => {
    setMessage('The saving function has started.');
    setMessageType('success');
    console.log('SAVE FUNCTION STARTED');

    if (saving) return;

    // Check required fields
    if (
      !name.trim() ||
      !category.trim() ||
      !price.trim() ||
      !quantity.trim() ||
      !expiryDate.trim()
    ) {
      showMessage('Please fill in all fields.', 'error');
      return;
    }

    // Medicine name constraint
    if (name.trim().length < 2 || name.trim().length > 150) {
      showMessage('Medicine name must contain 2–150 characters.', 'error');
      return;
    }

    // Category constraint
    if (!/^[a-zA-Z ]{2,50}$/.test(category.trim())) {
      showMessage('Category should contain only letters and spaces.', 'error');
      return;
    }

    // Price constraint
    const medicinePrice = Number(price);

    if (!Number.isFinite(medicinePrice) || medicinePrice <= 0) {
      showMessage('Price must be a valid number greater than zero.', 'error');
      return;
    }

    // Quantity constraint
    if (!/^\d+$/.test(quantity.trim())) {
      showMessage('Quantity must be a whole number of zero or more.', 'error');
      return;
    }

    const medicineQuantity = Number(quantity);

    if (!Number.isSafeInteger(medicineQuantity)) {
      showMessage('Enter a valid quantity.', 'error');
      return;
    }

    // Expiry date constraint
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(expiryDate.trim());

    if (!dateMatch) {
      showMessage('Enter expiry date as YYYY-MM-DD, e.g. 2027-12-31.', 'error');
      return;
    }

    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);

    const checkedDate = new Date(Date.UTC(year, month - 1, day));

    if (
      checkedDate.getUTCFullYear() !== year ||
      checkedDate.getUTCMonth() !== month - 1 ||
      checkedDate.getUTCDate() !== day
    ) {
      showMessage('Please enter a real calendar date.', 'error');
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          category: category.trim(),
          price: medicinePrice,
          quantity: medicineQuantity,
          expiry_date: expiryDate.trim(),
          supplier_id: null,
        }),
      });

      const responseText = await response.text();

      let result: any;

      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          'The PHP server did not return valid JSON. Check medicines.php.'
        );
      }

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message || `Server error: ${response.status}`
        );
      }

      showMessage(
        `Medicine saved successfully! Record ID: ${result.id}`,
        'success'
      );

      clearForm();
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred.';

      showMessage(errorMessage, 'error');
    } finally {
      setSaving(false);
    }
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

      <Text style={styles.title}>Medicine Management</Text>

      <Text style={styles.subtitle}>
        Add a new medicine to your pharmacy database
      </Text>

      <View style={styles.form}>
        {message !== '' && (
          <View
            style={[
              styles.messageBox,
              messageType === 'success'
                ? styles.successBox
                : styles.errorBox,
            ]}
          >
            <Text
              style={[
                styles.messageText,
                messageType === 'success'
                  ? styles.successText
                  : styles.errorText,
              ]}
            >
              {message}
            </Text>
          </View>
        )}

        <Text style={styles.label}>Medicine Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Paracetamol"
          value={name}
          onChangeText={setName}
          maxLength={150}
        />

        <Text style={styles.label}>Category *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Painkiller"
          value={category}
          onChangeText={setCategory}
          maxLength={50}
        />

        <Text style={styles.label}>Price per Unit (UGX) *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 500"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Quantity in Stock *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 100"
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="number-pad"
        />

        <Text style={styles.label}>Expiry Date *</Text>
        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD (e.g. 2027-12-31)"
          value={expiryDate}
          onChangeText={setExpiryDate}
        />

        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={() => {
            void saveMedicine();
          }}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveText}>SAVE MEDICINE</Text>
          )}
        </TouchableOpacity>
      </View>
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
    alignSelf: 'flex-start',
    paddingVertical: 10,
    marginBottom: 15,
  },
  backText: {
    color: '#087F8C',
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#087F8C',
  },
  subtitle: {
    fontSize: 14,
    color: '#667085',
    marginTop: 7,
    marginBottom: 22,
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#344054',
    marginBottom: 7,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 17,
    fontSize: 15,
    backgroundColor: '#FFFFFF',
  },
  saveButton: {
    height: 52,
    backgroundColor: '#087F8C',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  messageBox: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 18,
  },
  successBox: {
    backgroundColor: '#D1FAE5',
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
  },
  messageText: {
    fontSize: 14,
    fontWeight: '600',
  },
  successText: {
    color: '#065F46',
  },
  errorText: {
    color: '#991B1B',
  },
});