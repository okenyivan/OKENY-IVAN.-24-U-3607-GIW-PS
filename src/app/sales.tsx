import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'http://localhost/pharmacy_api';

type Medicine = {
  id: number;
  name: string;
  price: number;
  quantity: number;
  expiry_date: string | null;
};

type Customer = {
  id: number;
  name: string;
};

type SaleItem = {
  sale_item_id: number;
  medicine_id: number;
  medicine_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
};

type Sale = {
  id: number;
  customer_id: number | null;
  customer_name: string | null;
  total: number;
  sale_date: string;
  items: SaleItem[];
};

export default function SalesScreen() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [medicineId, setMedicineId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const showMessage = (message: string) => {
    if (typeof window !== 'undefined') {
      window.alert(message);
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [medicineResponse, salesResponse, customerResponse] =
        await Promise.all([
          fetch(`${API_URL}/medicines.php`),
          fetch(`${API_URL}/sales.php`),
          fetch(`${API_URL}/customers.php`),
        ]);

      if (
        !medicineResponse.ok ||
        !salesResponse.ok ||
        !customerResponse.ok
      ) {
        throw new Error('Could not connect to the pharmacy API.');
      }

      const medicineData = await medicineResponse.json();
      const salesData = await salesResponse.json();
      const customerData = await customerResponse.json();

      if (!medicineData.success) {
        throw new Error(medicineData.message || 'Could not load medicines.');
      }

      if (!salesData.success) {
        throw new Error(salesData.message || 'Could not load sales.');
      }

      const loadedMedicines: Medicine[] = (medicineData.medicines || []).map(
        (medicine: any) => ({
          id: Number(medicine.id),
          name: medicine.name,
          price: Number(medicine.price),
          quantity: Number(medicine.quantity),
          expiry_date: medicine.expiry_date || null,
        })
      );

      const loadedSales: Sale[] = (salesData.sales || []).map(
        (sale: any) => ({
          id: Number(sale.id),
          customer_id:
            sale.customer_id === null ? null : Number(sale.customer_id),
          customer_name: sale.customer_name || null,
          total: Number(sale.total),
          sale_date: sale.sale_date,
          items: (sale.items || []).map((item: any) => ({
            sale_item_id: Number(item.sale_item_id),
            medicine_id: Number(item.medicine_id),
            medicine_name: item.medicine_name,
            quantity: Number(item.quantity),
            unit_price: Number(item.unit_price),
            subtotal: Number(item.subtotal),
          })),
        })
      );

      setMedicines(loadedMedicines);
      setSales(loadedSales);

      if (customerData.success) {
        const loadedCustomers: Customer[] = (customerData.customers || []).map(
          (customer: any) => ({
            id: Number(customer.id),
            name: customer.name,
          })
        );

        setCustomers(loadedCustomers);
      }
    } catch (error) {
      showMessage(
        error instanceof Error
          ? error.message
          : 'Could not load pharmacy records.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const selectedMedicine = medicines.find(
    (medicine) => String(medicine.id) === medicineId
  );

  const isExpired = (medicine: Medicine) => {
    if (!medicine.expiry_date) return false;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(`${medicine.expiry_date}T00:00:00`);

    if (Number.isNaN(expiry.getTime())) return false;

    return expiry < today;
  };

  const saleQuantity = Number(quantity);

  const total =
    selectedMedicine &&
    Number.isInteger(saleQuantity) &&
    saleQuantity > 0
      ? selectedMedicine.price * saleQuantity
      : 0;

  const recordSale = async () => {
    if (!selectedMedicine) {
      showMessage('Please select a medicine first.');
      return;
    }

    if (!Number.isInteger(saleQuantity) || saleQuantity <= 0) {
      showMessage('Enter a whole number greater than zero.');
      return;
    }

    if (isExpired(selectedMedicine)) {
      showMessage('This medicine has expired and cannot be sold.');
      return;
    }

    if (saleQuantity > selectedMedicine.quantity) {
      showMessage(
        `Only ${selectedMedicine.quantity} unit(s) are available.`
      );
      return;
    }

    if (saving) return;

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/sales.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          customer_id: customerId ? Number(customerId) : null,
          items: [
            {
              medicine_id: selectedMedicine.id,
              quantity: saleQuantity,
            },
          ],
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Could not record the sale.');
      }

      setMedicineId('');
      setCustomerId('');
      setQuantity('');

      await loadData();

      showMessage(
        `Sale recorded successfully!\nSale ID: ${data.sale_id}\nTotal: UGX ${Number(
          data.total
        ).toLocaleString()}`
      );
    } catch (error) {
      showMessage(
        error instanceof Error
          ? error.message
          : 'Could not save the sale. Please try again.'
      );

      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const totalSales = sales.reduce(
    (sum, sale) => sum + sale.total,
    0
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.replace('/dashboard')}
      >
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Medicine Sales</Text>
      <Text style={styles.subtitle}>
        Record sales, assign customers, and update stock
      </Text>

      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Total Recorded Sales</Text>
        <Text style={styles.summaryAmount}>
          UGX {totalSales.toLocaleString()}
        </Text>
        <Text style={styles.summaryNote}>
          All saved sales, not just today's sales
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Select Customer</Text>

        <TouchableOpacity
          style={[
            styles.medicineOption,
            customerId === '' && styles.selectedMedicineOption,
          ]}
          onPress={() => setCustomerId('')}
        >
          <Text style={styles.medicineOptionText}>
            Walk-in Customer
          </Text>
        </TouchableOpacity>

        {customers.map((customer) => (
          <TouchableOpacity
            key={customer.id}
            style={[
              styles.medicineOption,
              customerId === String(customer.id) &&
                styles.selectedMedicineOption,
            ]}
            onPress={() => setCustomerId(String(customer.id))}
          >
            <Text style={styles.medicineOptionText}>
              {customer.name}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.label}>Choose Medicine</Text>

        {loading ? (
          <Text style={styles.emptyText}>Loading records...</Text>
        ) : medicines.length === 0 ? (
          <Text style={styles.emptyText}>
            No medicines available. Add a medicine first.
          </Text>
        ) : (
          medicines.map((medicine) => (
            <TouchableOpacity
              key={medicine.id}
              style={[
                styles.medicineOption,
                medicineId === String(medicine.id) &&
                  styles.selectedMedicineOption,
              ]}
              onPress={() => {
                if (isExpired(medicine)) {
                  showMessage(
                    'This medicine has expired and cannot be sold.'
                  );
                  return;
                }

                if (medicine.quantity <= 0) {
                  showMessage('This medicine is out of stock.');
                  return;
                }

                setMedicineId(String(medicine.id));
              }}
            >
              <View style={styles.optionInfo}>
                <Text style={styles.medicineName}>
                  {medicine.name}
                </Text>
                <Text style={styles.optionDetails}>
                  UGX {medicine.price.toLocaleString()} per unit
                </Text>
              </View>

              <View>
                <Text style={styles.stockText}>
                  Stock: {medicine.quantity}
                </Text>

                {isExpired(medicine) && (
                  <Text style={styles.expiredText}>EXPIRED</Text>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}

        <Text style={styles.label}>Quantity to Sell</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter quantity"
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="number-pad"
        />

        <View style={styles.totalBox}>
          <Text style={styles.totalLabel}>Sale Total</Text>
          <Text style={styles.totalAmount}>
            UGX {total.toLocaleString()}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.button, saving && styles.disabledButton]}
          onPress={recordSale}
          disabled={saving || loading}
        >
          <Text style={styles.buttonText}>
            {saving ? 'RECORDING...' : 'RECORD SALE'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={loadData}
          disabled={loading || saving}
        >
          <Text style={styles.refreshText}>REFRESH RECORDS</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Recent Sales</Text>

      {sales.length === 0 ? (
        <Text style={styles.emptyText}>No sales recorded yet.</Text>
      ) : (
        sales.map((sale) => (
          <View key={sale.id} style={styles.saleCard}>
            <Text style={styles.medicineName}>
              Sale #{sale.id}
            </Text>

            <Text style={styles.saleDetails}>
              Customer: {sale.customer_name || 'Walk-in customer'}
            </Text>

            <View style={styles.itemsContainer}>
              {sale.items.map((item) => (
                <View key={item.sale_item_id} style={styles.saleItemRow}>
                  <Text style={styles.itemText}>
                    • {item.medicine_name} (x{item.quantity})
                  </Text>
                  <Text style={styles.itemSubtotal}>
                    UGX {Number(item.subtotal).toLocaleString()}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={styles.saleTotal}>
              Total: UGX {sale.total.toLocaleString()}
            </Text>

            <Text style={styles.dateText}>
              {new Date(
                sale.sale_date.replace(' ', 'T')
              ).toLocaleString()}
            </Text>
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
  summary: {
    backgroundColor: '#087F8C',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  summaryLabel: { color: '#FFFFFF', fontSize: 14 },
  summaryAmount: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 8,
  },
  summaryNote: {
    color: '#DDF7F5',
    fontSize: 12,
    marginTop: 6,
  },
  form: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    elevation: 2,
  },
  label: {
    color: '#344054',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 10,
    marginBottom: 10,
  },
  medicineOption: {
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 8,
    padding: 12,
    marginBottom: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedMedicineOption: {
    borderColor: '#087F8C',
    backgroundColor: '#E6F5F4',
  },
  medicineOptionText: {
    color: '#243447',
    fontWeight: 'bold',
    fontSize: 15,
  },
  optionInfo: { flex: 1, marginRight: 8 },
  medicineName: {
    color: '#243447',
    fontWeight: 'bold',
    fontSize: 15,
  },
  optionDetails: {
    color: '#667085',
    marginTop: 5,
    fontSize: 12,
  },
  stockText: {
    color: '#087F8C',
    fontSize: 12,
    fontWeight: '600',
  },
  expiredText: {
    color: '#B42318',
    fontSize: 11,
    marginTop: 4,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 15,
    backgroundColor: '#FFFFFF',
  },
  totalBox: {
    backgroundColor: '#F4F7FA',
    borderRadius: 8,
    padding: 15,
    marginVertical: 10,
  },
  totalLabel: { color: '#667085', fontSize: 14 },
  totalAmount: {
    color: '#087F8C',
    fontWeight: 'bold',
    fontSize: 23,
    marginTop: 5,
  },
  button: {
    backgroundColor: '#087F8C',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  disabledButton: { opacity: 0.6 },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  refreshButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 5,
  },
  refreshText: {
    color: '#087F8C',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#243447',
    marginTop: 25,
    marginBottom: 12,
  },
  emptyText: { color: '#667085', marginVertical: 10 },
  saleCard: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 12,
  },
  saleDetails: { color: '#667085', marginTop: 6 },
  itemsContainer: {
    marginTop: 10,
    marginBottom: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F0F2F5',
    paddingVertical: 8,
  },
  saleItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  itemText: {
    color: '#344054',
    fontSize: 13,
    flex: 1,
  },
  itemSubtotal: {
    color: '#344054',
    fontSize: 13,
    fontWeight: '500',
  },
  saleTotal: {
    color: '#087F8C',
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 8,
  },
  dateText: {
    color: '#667085',
    fontSize: 12,
    marginTop: 6,
  },
});