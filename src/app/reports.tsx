import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  price: number | string;
  quantity: number;
  expiry_date: string;
};

type Sale = {
  id: number;
  total: number | string;
  sale_date: string;
  customer_name?: string | null;
};

type Supplier = {
  id: number;
  name: string;
  company: string;
};

type Customer = {
  id: number;
  name: string;
};

export default function ReportsScreen() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filteredSales, setFilteredSales] = useState<Sale[] | null>(null);

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);

      const [
        medicineResponse,
        salesResponse,
        supplierResponse,
        customerResponse,
      ] = await Promise.all([
        fetch(`${API_URL}/medicines.php`),
        fetch(`${API_URL}/sales.php`),
        fetch(`${API_URL}/suppliers.php`),
        fetch(`${API_URL}/customers.php`),
      ]);

      if (
        !medicineResponse.ok ||
        !salesResponse.ok ||
        !supplierResponse.ok ||
        !customerResponse.ok
      ) {
        throw new Error('Could not connect to the database.');
      }

      const medicineData = await medicineResponse.json();
      const salesData = await salesResponse.json();
      const supplierData = await supplierResponse.json();
      const customerData = await customerResponse.json();

      if (
        !medicineData.success ||
        !salesData.success ||
        !supplierData.success ||
        !customerData.success
      ) {
        throw new Error('Could not load report records.');
      }

      setMedicines(medicineData.medicines || []);
      setSales(salesData.sales || []);
      setSuppliers(supplierData.suppliers || []);
      setCustomers(customerData.customers || []);
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error
          ? error.message
          : 'Could not load report information.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadReports();
    }, [loadReports])
  );

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');

  const totalUnits = medicines.reduce(
    (sum, medicine) => sum + Number(medicine.quantity || 0),
    0
  );

  const stockValue = medicines.reduce(
    (sum, medicine) =>
      sum +
      Number(medicine.price || 0) *
        Number(medicine.quantity || 0),
    0
  );

  const lowStockMedicines = medicines.filter(
    (medicine) => Number(medicine.quantity) <= 10
  );

  const totalSales = sales.reduce(
    (sum, sale) => sum + Number(sale.total || 0),
    0
  );

  const todaySales = sales
    .filter((sale) => sale.sale_date?.slice(0, 10) === todayString)
    .reduce(
      (sum, sale) => sum + Number(sale.total || 0),
      0
    );

  const expiredOrExpiring = medicines.filter((medicine) => {
    if (!medicine.expiry_date) return false;

    const expiry = new Date(
      medicine.expiry_date.slice(0, 10) + 'T00:00:00'
    );

    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);

    if (Number.isNaN(expiry.getTime())) return false;

    const daysRemaining =
      (expiry.getTime() - todayDate.getTime()) /
      (1000 * 60 * 60 * 24);

    return daysRemaining <= 30;
  });

  const formatMoney = (amount: number) =>
    `UGX ${amount.toLocaleString('en-US')}`;

  const applyDateFilter = () => {
    if (!startDate.trim() || !endDate.trim()) {
      Alert.alert(
        'Missing Dates',
        'Please enter both the start date and end date.'
      );
      return;
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(startDate) || !datePattern.test(endDate)) {
      Alert.alert(
        'Invalid Date',
        'Enter dates in YYYY-MM-DD format, for example 2026-11-04.'
      );
      return;
    }

    const start = new Date(startDate + 'T00:00:00');
    const end = new Date(endDate + 'T00:00:00');

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start.toISOString().slice(0, 10) !== startDate ||
      end.toISOString().slice(0, 10) !== endDate
    ) {
      Alert.alert('Invalid Date', 'Please enter valid calendar dates.');
      return;
    }

    if (startDate > endDate) {
      Alert.alert(
        'Invalid Date Range',
        'The start date cannot be after the end date.'
      );
      return;
    }

    const results = sales.filter((sale) => {
      const saleDate = sale.sale_date?.slice(0, 10);
      return saleDate >= startDate && saleDate <= endDate;
    });

    setFilteredSales(results);
  };

  const clearDateFilter = () => {
    setStartDate('');
    setEndDate('');
    setFilteredSales(null);

    Alert.alert(
      'Filter Cleared',
      'All sales records are now displayed.'
    );
  };

  const displayedSales = filteredSales ?? sales;

  const displayedSalesTotal = displayedSales.reduce(
    (sum, sale) => sum + Number(sale.total || 0),
    0
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#087F8C" />
        <Text style={styles.loadingText}>Loading reports...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.navigate('/dashboard' as any)}
      >
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Pharmacy Reports</Text>
      <Text style={styles.subtitle}>
        Overview of sales and inventory records
      </Text>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={loadReports}
      >
        <Text style={styles.refreshText}>↻ Refresh Reports</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Sales Date Filter</Text>

      <View style={styles.card}>
        <Text style={styles.inputLabel}>Start Date</Text>
        <TextInput
          style={styles.dateInput}
          placeholder="YYYY-MM-DD e.g. 2026-11-01"
          value={startDate}
          onChangeText={setStartDate}
        />

        <Text style={styles.inputLabel}>End Date</Text>
        <TextInput
          style={styles.dateInput}
          placeholder="YYYY-MM-DD e.g. 2026-11-04"
          value={endDate}
          onChangeText={setEndDate}
        />

        <TouchableOpacity
          style={styles.filterButton}
          onPress={applyDateFilter}
        >
          <Text style={styles.refreshText}>Filter Sales</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.clearButton}
          onPress={clearDateFilter}
        >
          <Text style={styles.clearText}>Clear Filter</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Sales Summary</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>All Recorded Sales</Text>
        <Text style={styles.cardAmount}>
          {formatMoney(totalSales)}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>
          {filteredSales === null
            ? 'Sales in Selected View'
            : 'Filtered Sales Total'}
        </Text>
        <Text style={styles.cardAmount}>
          {formatMoney(displayedSalesTotal)}
        </Text>
        <Text style={styles.note}>
          {displayedSales.length} sales transactions displayed.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Sales Today</Text>
        <Text style={styles.cardAmount}>
          {formatMoney(todaySales)}
        </Text>
        <Text style={styles.note}>
          {sales.filter(
            (sale) => sale.sale_date?.slice(0, 10) === todayString
          ).length} sales recorded today.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Sales Transactions</Text>

      {displayedSales.length === 0 ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            No sales records found for this period.
          </Text>
        </View>
      ) : (
        displayedSales.map((sale) => (
          <View key={sale.id} style={styles.card}>
            <Text style={styles.expiryName}>
              Sale #{sale.id}
            </Text>
            <Text style={styles.note}>
              Customer: {sale.customer_name || 'Walk-in Customer'}
            </Text>
            <Text style={styles.note}>
              Date: {sale.sale_date}
            </Text>
            <Text style={styles.cardAmount}>
              {formatMoney(Number(sale.total || 0))}
            </Text>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Inventory Summary</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Different Medicines</Text>
        <Text style={styles.cardNumber}>{medicines.length}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Units in Stock</Text>
        <Text style={styles.cardNumber}>
          {totalUnits.toLocaleString()}
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Estimated Stock Value</Text>
        <Text style={styles.cardAmount}>
          {formatMoney(stockValue)}
        </Text>
        <Text style={styles.note}>
          Based on the medicine selling price.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Low-Stock Medicines</Text>
        <Text style={styles.cardNumber}>
          {lowStockMedicines.length}
        </Text>
        <Text style={styles.note}>
          Medicines with 10 units or fewer.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>Low-Stock Medicine Details</Text>

      {lowStockMedicines.length === 0 ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            No low-stock medicines found.
          </Text>
        </View>
      ) : (
        lowStockMedicines.map((medicine) => (
          <View key={medicine.id} style={styles.warningCard}>
            <Text style={styles.expiryName}>{medicine.name}</Text>
            <Text style={styles.note}>
              Remaining quantity: {medicine.quantity}
            </Text>
            <Text style={styles.warningText}>
              LOW STOCK — Consider restocking.
            </Text>
          </View>
        ))
      )}

      <Text style={styles.sectionTitle}>Expired or Expiring Soon</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>
          Expired or Expiring Medicines
        </Text>
        <Text style={styles.cardNumber}>
          {expiredOrExpiring.length}
        </Text>
        <Text style={styles.note}>
          Includes expired medicines and those expiring within 30 days.
        </Text>
      </View>

      {expiredOrExpiring.length === 0 ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            No medicines are currently marked as expired or expiring within 30 days.
          </Text>
        </View>
      ) : (
        expiredOrExpiring.map((medicine) => {
          const expiryDate = new Date(
            medicine.expiry_date.slice(0, 10) + 'T00:00:00'
          );

          const todayDate = new Date();
          todayDate.setHours(0, 0, 0, 0);

          const isExpired = expiryDate < todayDate;

          return (
            <View key={medicine.id} style={styles.expiryCard}>
              <Text style={styles.expiryName}>{medicine.name}</Text>
              <Text style={styles.note}>
                Expiry date: {medicine.expiry_date}
              </Text>
              <Text style={styles.expiryStatus}>
                {isExpired
                  ? 'EXPIRED — Do not sell'
                  : 'EXPIRING SOON — Check stock'}
              </Text>
            </View>
          );
        })
      )}

      <Text style={styles.sectionTitle}>Other Records</Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Suppliers</Text>
        <Text style={styles.cardNumber}>{suppliers.length}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Total Customers</Text>
        <Text style={styles.cardNumber}>{customers.length}</Text>
      </View>

      <Text style={styles.footer}>
        Reports are generated from records stored in your MySQL database.
      </Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F7FA',
  },
  loadingText: {
    marginTop: 12,
    color: '#667085',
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
    marginBottom: 15,
  },
  refreshButton: {
    backgroundColor: '#087F8C',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  refreshText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#243447',
    marginTop: 20,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 13,
    elevation: 2,
  },
  cardLabel: {
    fontSize: 14,
    color: '#667085',
  },
  cardAmount: {
    fontSize: 24,
    color: '#087F8C',
    fontWeight: 'bold',
    marginTop: 8,
  },
  cardNumber: {
    fontSize: 27,
    color: '#243447',
    fontWeight: 'bold',
    marginTop: 8,
  },
  note: {
    color: '#667085',
    fontSize: 12,
    marginTop: 7,
  },
  inputLabel: {
    fontSize: 14,
    color: '#243447',
    fontWeight: '600',
    marginBottom: 7,
    marginTop: 8,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: '#D0D5DD',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    marginBottom: 10,
  },
  filterButton: {
    backgroundColor: '#087F8C',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  clearButton: {
    backgroundColor: '#E4E7EC',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  clearText: {
    color: '#344054',
    fontWeight: 'bold',
  },
  notice: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 10,
  },
  noticeText: {
    color: '#667085',
    lineHeight: 21,
  },
  warningCard: {
    backgroundColor: '#FFF3E0',
    padding: 16,
    borderRadius: 10,
    marginBottom: 10,
  },
  warningText: {
    color: '#B54708',
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 8,
  },
  expiryCard: {
    backgroundColor: '#FFF3E0',
    padding: 16,
    borderRadius: 10,
    marginBottom: 10,
  },
  expiryName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#8A4B08',
  },
  expiryStatus: {
    color: '#B42318',
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 8,
  },
  footer: {
    textAlign: 'center',
    color: '#667085',
    fontSize: 12,
    marginTop: 22,
  },
});