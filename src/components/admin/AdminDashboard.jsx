import React, { useState, useEffect, useContext, useRef } from "react";
import { Bar, Line, Pie, Doughnut } from "react-chartjs-2";
import "./AdminDashboard.css";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from "chart.js";
import apiClient from "../hooks-personaliser/apiClient";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { FiDownload, FiRefreshCw, FiUsers, FiDollarSign, FiBook, FiUser } from "react-icons/fi";
import { UserContext } from "../../context/UserContext";
import { message } from "antd";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

export const AdminDashboard = ({ user }) => {
  const [platformStats, setPlatformStats] = useState(null);
  const [participationStats, setParticipationStats] = useState(null);
  const [userExpenseStats, setUserExpenseStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const { fetchUserDetails } = useContext(UserContext);

  // Refs for charts and dashboard
  const dashboardRef = useRef(null);
  const chartRefs = {
    bar: useRef(null),
    line: useRef(null),
    pie: useRef(null),
    doughnut: useRef(null),
    userExpense: useRef(null)
  };

  const fetchStats = async () => {
    try {
      const userDetails = await fetchUserDetails();
      if (!userDetails) {
        setError("Vous devez vous connecter d'abord");
        return;
      }

      setLoading(true);
      const [platformRes, participationRes, userExpenseRes] = await Promise.all([
        apiClient.get("/api/stats"),
        apiClient.get("/api/stats/participations"),
        apiClient.get("/api/stats/user-expenses")
      ]);

      setPlatformStats(platformRes.data.data);
      setParticipationStats(participationRes.data.data);
      setUserExpenseStats(userExpenseRes.data.data);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError("Erreur lors du chargement des statistiques");
      console.error("Error fetching stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const generatePDF = async () => {
    if (!platformStats || !participationStats || !userExpenseStats) {
      message.error('Veuillez attendre le chargement des données');
      return;
    }

    setGeneratingPdf(true);
    try {
      // Create PDF with better layout
      const pdf = new jsPDF('p', 'mm', 'a4');
      const date = new Date().toLocaleDateString('fr-FR');
      const time = new Date().toLocaleTimeString('fr-FR');

      // Add title page
      pdf.setFontSize(22);
      pdf.setTextColor(40, 40, 40);
      pdf.text('Rapport Administratif', 105, 30, { align: 'center' });

      pdf.setFontSize(16);
      pdf.text(`Généré le: ${date} à ${time}`, 105, 40, { align: 'center' });
      pdf.text(`Par: ${user?.nomEtPrenom || 'Administrateur'}`, 105, 50, { align: 'center' });

      // Add logo if available
      try {
        const logoUrl = '/img/logo-final-esprit.png';
        const logoResponse = await fetch(logoUrl);
        if (logoResponse.ok) {
          const logoBlob = await logoResponse.blob();
          const logoDataUrl = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(logoBlob);
          });

          pdf.addImage(logoDataUrl, 'PNG', 75, 60, 60, 60);
        }
      } catch (e) {
        console.log("Could not load logo for PDF", e);
      }

      pdf.addPage();

      // 1. Global Stats Section
      pdf.setFontSize(18);
      pdf.text('Statistiques Globales', 15, 20);

      pdf.setFontSize(12);
      let yPosition = 30;

      const totalUsers = platformStats.totalParticipants + platformStats.totalFormateurs +
        (user.role === 'SUPER_ADMIN' ? platformStats.totalAdmins : 0);

      const globalStats = [
        { icon: '💰', label: 'Chiffre d\'affaires total', value: `${platformStats.totalConfirmedTransactionsAmount.toLocaleString('fr-FR')} DT` },
        { icon: '📚', label: 'Formations disponibles', value: platformStats.totalFormations.toString() },
        {
          icon: '👥',
          label: 'Participants',
          value: `${platformStats.totalParticipants}/${totalUsers}`
        },
        {
          icon: '👨‍🏫',
          label: 'Formateurs',
          value: `${platformStats.totalFormateurs}/${totalUsers}`
        }
      ];

      if (user.role === 'SUPER_ADMIN') {
        globalStats.push({
          icon: '🔒',
          label: 'Administrateurs',
          value: `${platformStats.totalAdmins}/${totalUsers}`
        });
      }

      // Draw global stats as cards
      let xPosition = 15;
      globalStats.forEach((stat, index) => {
        if (index > 0 && index % 2 === 0) {
          xPosition = 15;
          yPosition += 30;
        }

        pdf.setFillColor(240, 240, 240);
        pdf.roundedRect(xPosition, yPosition, 85, 25, 3, 3, 'F');
        pdf.setTextColor(0, 0, 0);
        pdf.setFontSize(10);
        pdf.text(stat.icon, xPosition + 5, yPosition + 8);
        pdf.setFontSize(8);
        pdf.text(stat.label, xPosition + 15, yPosition + 8);
        pdf.setFontSize(10);
        pdf.text(stat.value.toString(), xPosition + 15, yPosition + 16); // Ensure value is string

        xPosition += 95;
      });

      yPosition += 40;

      // 2. User Expense Statistics
      pdf.setFontSize(18);
      pdf.text('Dépenses par Utilisateur', 15, yPosition);
      yPosition += 10;

      if (userExpenseStats.length > 0) {
        // Create a table for user expenses
        pdf.setFontSize(10);
        pdf.setTextColor(255, 255, 255);
        pdf.setFillColor(74, 111, 165);
        pdf.rect(15, yPosition, 180, 8, 'F');
        pdf.text('Utilisateur', 20, yPosition + 6);
        pdf.text('Formations', 100, yPosition + 6);
        pdf.text('Dépense totale', 150, yPosition + 6);

        yPosition += 8;
        pdf.setTextColor(0, 0, 0);

        userExpenseStats.slice(0, 10).forEach((userExpense, index) => {
          if (yPosition > 250) { // Prevent overflow
            pdf.addPage();
            yPosition = 20;
          }

          pdf.setFillColor(index % 2 === 0 ? 255 : 240);
          pdf.rect(15, yPosition, 180, 8, 'F');
          pdf.text(userExpense.userFullName, 20, yPosition + 6);
          pdf.text(userExpense.formationCount.toString(), 100, yPosition + 6);
          pdf.text(`${userExpense.totalExpense.toLocaleString('fr-FR')} DT`, 150, yPosition + 6);

          yPosition += 8;
        });
      } else {
        pdf.text('Aucune donnée disponible', 20, yPosition + 10);
      }

      // 3. Charts Section (as images)
      pdf.addPage();
      pdf.setFontSize(18);
      pdf.text('Graphiques Statistiques', 15, 20);

      // Function to capture and add chart as image
      const addChartToPdf = async (chartRef, title, yPos) => {
        if (!chartRef.current) return yPos;

        try {
          const canvas = await html2canvas(chartRef.current, {
            scale: 2,
            backgroundColor: '#FFFFFF',
            logging: false
          });

          const imgData = canvas.toDataURL('image/png');
          const imgWidth = 180;
          const imgHeight = (canvas.height * imgWidth) / canvas.width;

          if (yPos + imgHeight > 250) {
            pdf.addPage();
            yPos = 20;
          }

          pdf.text(title, 15, yPos);
          yPos += 10;
          pdf.addImage(imgData, 'PNG', 15, yPos, imgWidth, imgHeight);
          return yPos + imgHeight + 10;
        } catch (e) {
          console.error(`Error capturing chart ${title}:`, e);
          return yPos;
        }
      };

      // Add each chart to PDF
      let currentY = 30;
      currentY = await addChartToPdf(chartRefs.bar, 'Participants par formation', currentY);
      currentY = await addChartToPdf(chartRefs.line, 'Participations par jour', currentY);
      currentY = await addChartToPdf(chartRefs.pie, 'Répartition des utilisateurs', currentY);
      await addChartToPdf(chartRefs.doughnut, 'Dépenses des utilisateurs', currentY);

      // Save PDF
      pdf.save(`rapport-admin-${date.replace(/\//g, '-')}-${time.replace(/:/g, '-')}.pdf`);

    } catch (err) {
      console.error("Error generating PDF:", err);
      message.error('Erreur lors de la génération du PDF');
    } finally {
      setGeneratingPdf(false);
    }
  };

  // ... rest of the component remains the same ...
  const prepareChartData = () => {
    if (!participationStats || !platformStats || !userExpenseStats) return {};

    const sortedFormations = [...participationStats.formations].sort(
      (a, b) => b.participantCount - a.participantCount
    );

    // Calculate total users count including admins for SUPER_ADMIN
    const totalUsers = platformStats.totalParticipants + platformStats.totalFormateurs +
      (user.role === 'SUPER_ADMIN' ? platformStats.totalAdmins : 0);

    return {
      participationByFormation: {
        labels: sortedFormations.map(f => f.formationTitle),
        datasets: [{
          label: 'Participants',
          data: sortedFormations.map(f => f.participantCount),
          backgroundColor: 'rgba(54, 162, 235, 0.7)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 2
        }]
      },
      participationByDay: {
        labels: participationStats.days.map(d => d.date),
        datasets: [{
          label: 'Participations',
          data: participationStats.days.map(d => d.transactionCount),
          backgroundColor: 'rgba(75, 192, 192, 0.7)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 2,
          tension: 0.3
        }]
      },
      userDistribution: {
        labels: [
          `Participants (${platformStats.totalParticipants})`,
          `Formateurs (${platformStats.totalFormateurs})`,
          ...(user.role === 'SUPER_ADMIN' ? [`Admins (${platformStats.totalAdmins})`] : [])
        ],
        datasets: [{
          label: 'Répartition des utilisateurs',
          data: [
            platformStats.totalParticipants,
            platformStats.totalFormateurs,
            ...(user.role === 'SUPER_ADMIN' ? [platformStats.totalAdmins] : [])
          ],
          backgroundColor: [
            'rgba(54, 162, 235, 0.7)',
            'rgba(255, 99, 132, 0.7)',
            ...(user.role === 'SUPER_ADMIN' ? ['rgba(153, 102, 255, 0.7)'] : [])
          ],
          borderColor: [
            'rgba(54, 162, 235, 1)',
            'rgba(255, 99, 132, 1)',
            ...(user.role === 'SUPER_ADMIN' ? ['rgba(153, 102, 255, 1)'] : [])
          ],
          borderWidth: 1
        }]
      },
      userExpenseDistribution: {
        labels: userExpenseStats.map(u => u.userFullName),
        datasets: [{
          label: 'Dépenses totales (DT)',
          data: userExpenseStats.map(u => u.totalExpense),
          backgroundColor: 'rgba(255, 159, 64, 0.7)',
          borderColor: 'rgba(255, 159, 64, 1)',
          borderWidth: 1
        }]
      },
      sortedFormations,
      totalUsers
    };
  };

  const {
    participationByFormation,
    participationByDay,
    userDistribution,
    userExpenseDistribution,
    sortedFormations,
    totalUsers
  } = prepareChartData();

  if (loading) {
    return (
      <div className="admin-dashboard">
        <div className="dashboard-header">
          <h4>Tableau de bord administrateur</h4>
        </div>
        <div className="loading-state">
          <div className="spinner-container">
            <div className="spinner"></div>
          </div>
          <p>Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-dashboard">
        <div className="dashboard-header">
          <h2>Tableau de bord administrateur</h2>
        </div>
        <div className="error-state">
          <p className="error-message">{error}</p>
          <button className="retry-btn" onClick={fetchStats}>
            <FiRefreshCw /> Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard" ref={dashboardRef}>
      <div className="dashboard-header">
        <div className="header-content">
              <div className="header-title-section">

            <h2 className="dashboard-title">Tableau de bord administrateur</h2>
            {user.role === 'SUPER_ADMIN' && (
              <span className="super-admin-badge">SUPER ADMIN</span>
            )}
          </div>

          <div className="header-info-actions">
            {lastUpdated && (
              <div className="header-info">
                <div className="last-updated">
                  Dernière mise à jour: {lastUpdated.toLocaleTimeString('fr-FR')}
                </div>
              </div>
            )}

            <div className="header-actions">
              <button
                className="action-btn refresh-btn"
                onClick={fetchStats}
                disabled={loading}
              >
                {loading ? (
                  <span><FiRefreshCw className="spinning" /> Chargement...</span>
                ) : (
                  <span><FiRefreshCw /> Actualiser</span>
                )}
              </button>
              <button
                className="action-btn generate-pdf-btn"
                onClick={generatePDF}
                disabled={generatingPdf || loading}
              >
                {generatingPdf ? (
                  <span><FiRefreshCw className="spinning" /> Génération...</span>
                ) : (
                  <span><FiDownload /> Générer PDF</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div id="dashboard-content">
        <section className="stats-overview">
          <h1 className="section-title">Statistiques Globales</h1>
          <div className="stats-grid">
            <div className="stat-card revenue">
              <div className="stat-icon"><FiDollarSign size={24} /></div>
              <div className="stat-content">
                <h3>Chiffre d'affaires</h3>
                <p>{platformStats?.totalConfirmedTransactionsAmount?.toLocaleString('fr-FR')} DT</p>
              </div>
            </div>
            <div className="stat-card courses">
              <div className="stat-icon"><FiBook size={24} /></div>
              <div className="stat-content">
                <h3>Formations disponibles</h3>
                <p>{platformStats?.totalFormations}</p>
              </div>
            </div>
            <div className="stat-card participants">
              <div className="stat-icon"><FiUsers size={24} /></div>
              <div className="stat-content">
                <h3>Participants</h3>
                <p>{platformStats?.totalParticipants}/{totalUsers}</p>
              </div>
            </div>
            <div className="stat-card trainers">
              <div className="stat-icon"><FiUser size={24} /></div>
              <div className="stat-content">
                <h3>Formateurs</h3>
                <p>{platformStats?.totalFormateurs}/{totalUsers}</p>
              </div>
            </div>
            {user.role === 'SUPER_ADMIN' && (
              <div className="stat-card admins">
                <div className="stat-icon">🔒</div>
                <div className="stat-content">
                  <h3>Administrateurs</h3>
                  <p>{platformStats?.totalAdmins}/{totalUsers}</p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="charts-section">
          <h1 className="section-title">Analyse Détailée</h1>

          <div className="chart-row">
            <div className="chart-container" ref={chartRefs.bar}>
              <h3>Participants par formation</h3>
              {participationByFormation && (
                <Bar
                  data={participationByFormation}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                      tooltip: {
                        callbacks: {
                          label: function (context) {
                            return `${context.dataset.label}: ${context.raw}`;
                          }
                        }
                      }
                    },
                  }}
                />
              )}
            </div>

            <div className="chart-container" ref={chartRefs.line}>
              <h3>Participations par jour</h3>
              {participationByDay && (
                <Line
                  data={participationByDay}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        ticks: {
                          stepSize: 1,
                          precision: 0
                        }
                      }
                    }
                  }}
                />
              )}
            </div>
          </div>

          <div className="chart-row">
            <div className="chart-container" ref={chartRefs.pie}>
              <h3>Répartition des utilisateurs</h3>
              {userDistribution && (
                <Pie
                  data={userDistribution}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                    },
                  }}
                />
              )}
            </div>

            <div className="chart-container" ref={chartRefs.doughnut}>
              <h3>Dépenses des utilisateurs</h3>
              {userExpenseDistribution && (
                <Doughnut
                  data={{
                    labels: userExpenseDistribution.labels.slice(0, 5), // Show top 5 only
                    datasets: [{
                      ...userExpenseDistribution.datasets[0],
                      backgroundColor: [
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(54, 162, 235, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)',
                        'rgba(153, 102, 255, 0.7)'
                      ]
                    }]
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        position: 'top',
                      },
                      tooltip: {
                        callbacks: {
                          label: function (context) {
                            return `${context.label}: ${context.raw.toLocaleString('fr-FR')} DT`;
                          }
                        }
                      }
                    }
                  }}
                />
              )}
            </div>
          </div>

          <div className="chart-row">
            <div className="chart-container">
              <h3>Top 5 formations</h3>
              {sortedFormations?.length > 0 ? (
                <div className="top-courses">
                  {sortedFormations.slice(0, 5).map((formation, index) => (
                    <div key={formation.formationId} className="course-item">
                      <span className={`rank rank-${index + 1}`}>{index + 1}</span>
                      <span className="name">{formation.formationTitle}</span>
                      <span className="count">{formation.participantCount} participants</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">Aucune donnée disponible</p>
              )}
            </div>

            <div className="chart-container">
              <h3>Top 5 dépenses utilisateurs</h3>
              {userExpenseStats?.length > 0 ? (
                <div className="top-courses">
                  {userExpenseStats.slice(0, 5).map((userExpense, index) => (
                    <div key={userExpense.userId} className="course-item">
                      <span className={`rank rank-${index + 1}`}>{index + 1}</span>
                      <span className="name">{userExpense.userFullName}</span>
                      <span className="count">{userExpense.totalExpense.toLocaleString('fr-FR')} DT</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-data">Aucune donnée disponible</p>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};