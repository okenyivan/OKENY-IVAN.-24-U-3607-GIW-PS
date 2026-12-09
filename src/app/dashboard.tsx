
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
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

type Sale = {
  total: number | string;
  sale_date: string;
};

type DashboardStats = {
  totalMedicines: number;
  lowStock: number;
  todaySales: number;
  expiringMedicines: number;
  totalSuppliers: number;
  totalCustomers: number;
};

export default function Dashboard() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState<DashboardStats>({
    totalMedicines: 0,
    lowStock: 0,
    todaySales: 0,
    expiringMedicines: 0,
    totalSuppliers: 0,
    totalCustomers: 0,
  });

  const menuItems = [
    { title: 'Medicines', icon: '💊', description: 'Manage medicines' },
    {
      title: 'View Medicines',
      icon: '📦',
      description: 'View saved medicines and stock',
    },
    { title: 'Sales', icon: '🧾', description: 'Record and view sales' },
    { title: 'Customers', icon: '👥', description: 'Manage customers' },
    { title: 'Suppliers', icon: '🚚', description: 'Manage suppliers' },
    { title: 'Reports', icon: '📊', description: 'View pharmacy reports' },
  ];

  const loadDashboardData = useCallback(async () => {
    try {
      const [
        medicinesResponse,
        salesResponse,
        suppliersResponse,
        customersResponse,
      ] = await Promise.all([
        fetch(`${API_URL}/medicines.php`),
        fetch(`${API_URL}/sales.php`),
        fetch(`${API_URL}/suppliers.php`),
        fetch(`${API_URL}/customers.php`),
      ]);

      if (
        !medicinesResponse.ok ||
        !salesResponse.ok ||
        !suppliersResponse.ok ||
        !customersResponse.ok
      ) {
        throw new Error('Could not connect to all pharmacy API files.');
      }

      const [
        medicinesData,
        salesData,
        suppliersData,
        customersData,
      ] = await Promise.all([
        medicinesResponse.json(),
        salesResponse.json(),
        suppliersResponse.json(),
        customersResponse.json(),
      ]);

      if (
        !medicinesData.success ||
        !salesData.success ||
        !suppliersData.success ||
        !customersData.success
      ) {
        throw new Error('Could not load dashboard information.');
      }

      const medicines: Medicine[] = medicinesData.medicines || [];
      const sales: Sale[] = salesData.sales || [];
      const suppliers = suppliersData.suppliers || [];
      const customers = customersData.customers || [];

      // Get today's date in local time.
      const now = new Date();

      const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, '0'),
        String(now.getDate()).padStart(2, '0'),
      ].join('-');

      // Calculate today's sales.
      const todaySales = sales.reduce((sum, sale) => {
        const saleDay = String(sale.sale_date || '').slice(0, 10);

        if (saleDay === today) {
          return sum + Number(sale.total || 0);
        }

        return sum;
      }, 0);

      // Calculate medicines expiring within the next 30 days.
      const startOfToday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );

      const thirtyDaysFromNow = new Date(startOfToday);
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

      const expiringMedicines = medicines.filter((medicine) => {
        if (!medicine.expiry_date) return false;

        const parts = medicine.expiry_date
          .slice(0, 10)
          .split('-')
          .map(Number);

        if (parts.length !== 3 || parts.some(Number.isNaN)) {
          return false;
        }

        const expiryDate = new Date(parts[0], parts[1] - 1, parts[2]);

        return (
          expiryDate >= startOfToday &&
          expiryDate <= thirtyDaysFromNow
        );
      }).length;

      // Update all dashboard statistics.
      setStats({
        totalMedicines: medicines.length,

        lowStock: medicines.filter(
          (medicine) => Number(medicine.quantity) <= 10
        ).length,

        todaySales,

        expiringMedicines,

        totalSuppliers: suppliers.length,

        totalCustomers: customers.length,
      });
    } catch (error) {
      console.error('Unable to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadDashboardData();
    }, [loadDashboardData])
  );

  const formatUGX = (amount: number) =>
    `UGX ${Math.round(amount).toLocaleString('en-UG')}`;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Welcome back!</Text>
          <Text style={styles.heading}>Pharmacy Dashboard</Text>
        </View>
        <Text style={styles.logo}>💊</Text>
      </View>

      <Text style={styles.sectionTitle}>Overview</Text>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#087F8C"
          style={styles.loader}
        />
      ) : (
        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { borderLeftColor: '#087F8C' }]}>
            <Text style={styles.statIcon}>💊</Text>
            <Text style={styles.statLabel}>Total Medicines</Text>
            <Text style={styles.statNumber}>
              {stats.totalMedicines}
            </Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#E89B25' }]}>
            <Text style={styles.statIcon}>📦</Text>
            <Text style={styles.statLabel}>Low Stock</Text>
            <Text style={styles.statNumber}>{stats.lowStock}</Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#269653' }]}>
            <Text style={styles.statIcon}>🧾</Text>
            <Text style={styles.statLabel}>Today's Sales</Text>
            <Text style={styles.statNumber}>
              {formatUGX(stats.todaySales)}
            </Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#D94A4A' }]}>
            <Text style={styles.statIcon}>⏰</Text>
            <Text style={styles.statLabel}>Expiring Medicines</Text>
            <Text style={styles.statNumber}>
              {stats.expiringMedicines}
            </Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#7057B8' }]}>
            <Text style={styles.statIcon}>🚚</Text>
            <Text style={styles.statLabel}>Total Suppliers</Text>
            <Text style={styles.statNumber}>
              {stats.totalSuppliers}
            </Text>
          </View>

          <View style={[styles.statCard, { borderLeftColor: '#1687C9' }]}>
            <Text style={styles.statIcon}>👥</Text>
            <Text style={styles.statLabel}>Total Customers</Text>
            <Text style={styles.statNumber}>
              {stats.totalCustomers}
            </Text>
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Pharmacy Services</Text>

      <View style={styles.menuContainer}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.title}
            style={styles.menuCard}
            activeOpacity={0.7}
            onPress={() => {
              if (item.title === 'Medicines') {
                router.navigate('/medicines' as any);
              } else if (item.title === 'View Medicines') {
                router.navigate('/view-medicines' as any);
              } else if (item.title === 'Sales') {
                router.navigate('/sales' as any);
              } else if (item.title === 'Suppliers') {
                router.navigate('/suppliers' as any);
              } else if (item.title === 'Customers') {
                router.navigate('/customers' as any);
              } else if (item.title === 'Reports') {
                router.navigate('/reports' as any);
              } else {
                setActivePage(item.title);
              }
            }}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <Text style={styles.menuTitle}>{item.title}</Text>
            <Text style={styles.menuDescription}>
              {item.description}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activePage !== 'Dashboard' && (
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>{activePage}</Text>
          <Text style={styles.noticeText}>
            This page will be developed in the next steps.
          </Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => setActivePage('Dashboard')}
          >
            <Text style={styles.backButtonText}>Back to Dashboard</Text>
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={() => router.replace('/')}
      >
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>Pharmacy Management System</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FA',
  },
  header: {
    backgroundColor: '#087F8C',
    padding: 24,
    paddingTop: 45,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  welcome: {
    color: '#DDF7F5',
    fontSize: 15,
    marginBottom: 6,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
  },
  logo: {
    fontSize: 38,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#243447',
    marginHorizontal: 18,
    marginTop: 24,
    marginBottom: 14,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 15,
    marginBottom: 12,
    borderRadius: 10,
    borderLeftWidth: 4,
    elevation: 2,
  },
  statIcon: {
    fontSize: 25,
    marginBottom: 8,
  },
  statLabel: {
    color: '#667085',
    fontSize: 12,
  },
  statNumber: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#243447',
    marginTop: 7,
  },
  loader: {
    marginVertical: 30,
  },
  menuContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
    justifyContent: 'space-between',
  },
  menuCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginBottom: 12,
    borderRadius: 10,
    elevation: 2,
  },
  menuIcon: {
    fontSize: 28,
    marginBottom: 10,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#243447',
  },
  menuDescription: {
    color: '#667085',
    fontSize: 12,
    marginTop: 5,
  },
  notice: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 18,
    borderRadius: 10,
  },
  noticeTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#087F8C',
  },
  noticeText: {
    color: '#667085',
    marginTop: 8,
  },
  backButton: {
    backgroundColor: '#087F8C',
    padding: 12,
    borderRadius: 7,
    alignItems: 'center',
    marginTop: 15,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#D94A4A',
    padding: 15,
    marginHorizontal: 16,
    marginTop: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  logoutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    textAlign: 'center',
    color: '#667085',
    marginVertical: 22,
    fontSize: 12,
  },
});
