import React, { useState, useEffect, useCallback } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend
} from 'recharts';
import { ChevronRight } from 'lucide-react';

const HierarchicalDataExplorer = () => {
  const [sampleData, setSampleData] = useState([]);
  const [currentLevel, setCurrentLevel] = useState('brand');
  const [selectedPath, setSelectedPath] = useState({});
  const [chartData, setChartData] = useState([]);
  const [lineChartData, setLineChartData] = useState([]);
  const [breadcrumb, setBreadcrumb] = useState([]);

  const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#00ff00', '#ff00ff', '#00ffff', '#ff0000'];

  useEffect(() => {
    fetch('clothing_data_gain_lucky_2023_export_top20.json')
      .then((res) => res.json())
      .then((data) => setSampleData(data))
      .catch((err) => console.error("Failed to load data", err));
  }, []);

  const getGroupField = useCallback(() => {
    switch (currentLevel) {
      case 'brand': return 'brands';
      case 'buyer': return 'buyer';
      case 'fabric_type': return 'label_fabric';
      case 'product': return 'fabricTypes';
      case 'percent_material': return 'percent_material';
      default: return 'brands';
    }
  }, [currentLevel]);

  const processData = useCallback(() => {
    let filteredData = [...sampleData];
    if (selectedPath.brand) {
      filteredData = filteredData.filter(item => item.brands === selectedPath.brand);
    }
    if (selectedPath.buyer) {
      filteredData = filteredData.filter(item => item.buyer === selectedPath.buyer);
    }
    if (selectedPath.fabric_type) {
      filteredData = filteredData.filter(item => item.label_fabric === selectedPath.fabric_type);
    }
    if (selectedPath.product) {
      filteredData = filteredData.filter(item => item.fabricTypes === selectedPath.product);
    }
    if (selectedPath.percent_material) {
      filteredData = filteredData.filter(item => item.percent_material === selectedPath.percent_material);
    }

    if (currentLevel === 'monthly_trends') {
      const monthlyData = {};
      filteredData.forEach(item => {
        const month = new Date(item.TradeDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
        if (!monthlyData[month]) {
          monthlyData[month] = { total: 0, count: 0 };
        }
        monthlyData[month].total += item.unitPrice_currency;
        monthlyData[month].count += 1;
      });

      const lineData = Object.entries(monthlyData)
        .map(([month, data]) => ({
          month,
          avgPrice: (data.total / data.count).toFixed(2)
        }))
        .sort((a, b) => new Date(a.month) - new Date(b.month));

      setLineChartData(lineData);
    } else {
      const groupField = getGroupField();
      const groups = {};

      filteredData.forEach(item => {
        const key = item[groupField];
        if (!groups[key]) {
          groups[key] = 0;
        }
        groups[key] += item.quantity;
      });

      const buttonData = Object.entries(groups).map(([name, quantity]) => ({
        name,
        quantity
      }));

      setChartData(buttonData);
    }
  }, [currentLevel, selectedPath, sampleData, getGroupField]);

  useEffect(() => {
    processData();
  }, [processData]);

  const handleSelection = (selectedItem) => {
    const newPath = { ...selectedPath };
    const newBreadcrumb = [...breadcrumb];

    switch (currentLevel) {
      case 'brand':
        newPath.brand = selectedItem;
        newBreadcrumb.push({ level: 'brand', value: selectedItem });
        setCurrentLevel('buyer');
        break;
      case 'buyer':
        newPath.buyer = selectedItem;
        newBreadcrumb.push({ level: 'buyer', value: selectedItem });
        setCurrentLevel('fabric_type');
        break;
      case 'fabric_type':
        newPath.fabric_type = selectedItem;
        newBreadcrumb.push({ level: 'fabric_type', value: selectedItem });
        setCurrentLevel('product');
        break;
      case 'product':
        newPath.product = selectedItem;
        newBreadcrumb.push({ level: 'product', value: selectedItem });
        setCurrentLevel('percent_material');
        break;
      case 'percent_material':
        newPath.percent_material = selectedItem;
        newBreadcrumb.push({ level: 'percent_material', value: selectedItem });
        setCurrentLevel('monthly_trends');
        break;
      default:
        // Handle unexpected currentLevel values
        console.warn('Unexpected currentLevel:', currentLevel);
        break;
    }

    setSelectedPath(newPath);
    setBreadcrumb(newBreadcrumb);
  };

  const handlePieClick = (data) => {
    if (data && data.name) {
      handleSelection(data.name);
    }
  };

  const handleBreadcrumbClick = (index) => {
    const newBreadcrumb = breadcrumb.slice(0, index + 1);
    setBreadcrumb(newBreadcrumb);

    const newPath = {};
    newBreadcrumb.forEach(item => {
      switch (item.level) {
        case 'brand': 
          newPath.brand = item.value; 
          break;
        case 'buyer': 
          newPath.buyer = item.value; 
          break;
        case 'fabric_type': 
          newPath.fabric_type = item.value; 
          break;
        case 'product': 
          newPath.product = item.value; 
          break;
        case 'percent_material': 
          newPath.percent_material = item.value; 
          break;
        default:
          // Handle unexpected level values
          console.warn('Unexpected level in breadcrumb:', item.level);
          break;
      }
    });
    setSelectedPath(newPath);

    const levels = ['brand', 'buyer', 'fabric_type', 'product', 'percent_material', 'monthly_trends'];
    setCurrentLevel(levels[index + 1] || 'brand');
  };

  const resetToStart = () => {
    setCurrentLevel('brand');
    setSelectedPath({});
    setBreadcrumb([]);
    setChartData([]);
    setLineChartData([]);
  };

  const getLevelTitle = () => {
    switch (currentLevel) {
      case 'brand': return 'Select Brand';
      case 'buyer': return 'Select Buyer';
      case 'fabric_type': return 'Select Fabric Type';
      case 'product': return 'Select Product Type';
      case 'percent_material': return 'Select Material Composition';
      case 'monthly_trends': return 'Monthly Average Unit Price';
      default: return '';
    }
  };

  const renderCustomizedLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }) => {
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize="12"
        fontWeight="bold"
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Hierarchical Data Explorer</h1>
        <button 
          onClick={resetToStart} 
          className="px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white font-medium rounded-lg shadow-md hover:shadow-lg transition-all duration-300 transform hover:scale-105"
        >
          <span className="flex items-center space-x-2">
            <span>Reset</span>
            <div className="w-4 h-4 border-2 border-white/60 rounded-full"></div>
          </span>
        </button>
      </div>

      {breadcrumb.length > 0 && (
        <div className="flex items-center space-x-2 mb-4 p-3 bg-gray-100 rounded-lg">
          <span className="text-sm font-medium text-gray-600">Path:</span>
          {breadcrumb.map((item, index) => (
            <React.Fragment key={index}>
              <button
                onClick={() => handleBreadcrumbClick(index)}
                className="px-3 py-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 font-medium text-sm rounded-md transition-all duration-200 transform hover:scale-105"
              >
                {item.value}
              </button>
              {index < breadcrumb.length - 1 && (
                <ChevronRight className="w-4 h-4 text-gray-400" />
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      <h2 className="text-xl font-semibold text-gray-700 mb-4">{getLevelTitle()}</h2>

      {['brand', 'buyer', 'fabric_type', 'product'].includes(currentLevel) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {chartData.map((item, index) => (
            <button
              key={index}
              onClick={() => handleSelection(item.name)}
              className="group relative p-6 bg-gradient-to-br from-white to-gray-50 hover:from-blue-50 hover:to-indigo-100 border border-gray-200 hover:border-blue-300 rounded-xl shadow-sm hover:shadow-lg text-left transition-all duration-300 transform hover:scale-105 hover:-translate-y-1"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-blue-400/0 to-purple-400/0 group-hover:from-blue-400/5 group-hover:to-purple-400/5 rounded-xl transition-all duration-300"></div>
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-400 to-purple-500 opacity-60 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-x-2 group-hover:translate-x-0">
                    Click to explore
                  </div>
                </div>
                <div className="font-semibold text-gray-800 group-hover:text-gray-900 text-lg mb-2 line-clamp-2">
                  {item.name}
                </div>
                <div className="flex items-center space-x-2">
                  <div className="text-sm font-medium text-gray-500">Quantity:</div>
                  <div className="text-lg font-bold text-blue-600 group-hover:text-blue-700">
                    {item.quantity.toLocaleString()}
                  </div>
                </div>
                <div className="mt-3 w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-400 to-purple-500 rounded-full transition-all duration-500 ease-out transform origin-left group-hover:scale-x-110"
                    style={{ 
                      width: `${Math.min((item.quantity / Math.max(...chartData.map(d => d.quantity))) * 100, 100)}%` 
                    }}
                  ></div>
                </div>
              </div>
              <div className="absolute bottom-0 right-0 w-16 h-16 bg-gradient-to-tl from-blue-100/20 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </button>
          ))}
        </div>
      )}

      {currentLevel === 'percent_material' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
          <h3 className="text-lg font-semibold mb-4 text-center">
            Material Composition Distribution
          </h3>
          <div className="flex flex-col lg:flex-row items-center justify-center space-y-4 lg:space-y-0 lg:space-x-8">
            <div className="w-full lg:w-1/2">
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={renderCustomizedLabel}
                    outerRadius={150}
                    fill="#8884d8"
                    dataKey="quantity"
                    onClick={handlePieClick}
                    style={{ cursor: 'pointer' }}
                  >
                    {chartData.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={COLORS[index % COLORS.length]}
                        stroke="#fff"
                        strokeWidth={2}
                        style={{ cursor: 'pointer' }}
                      />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value, name) => [value.toLocaleString(), 'Quantity']}
                    labelFormatter={(label) => `Material: ${label}`}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full lg:w-1/2">
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-700 mb-3">Material Breakdown</h4>
                <div className="space-y-2">
                  {chartData.map((item, index) => (
                    <div 
                      key={index} 
                      className="flex items-center justify-between p-3 bg-white rounded-lg cursor-pointer hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 hover:shadow-md border border-gray-100 hover:border-blue-200 transition-all duration-300 transform hover:scale-102"
                      onClick={() => handleSelection(item.name)}
                    >
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        ></div>
                        <span className="font-medium text-gray-800">{item.name}</span>
                      </div>
                      <span className="text-sm text-gray-600">{item.quantity.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-sm text-gray-500 text-center">
                  Click on any pie slice or material to view monthly trends
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {currentLevel === 'monthly_trends' && (
        <div className="bg-white rounded-lg shadow-lg p-6 mt-6">
          <h3 className="text-lg font-semibold mb-4 text-center">
            Monthly Average Unit Price
          </h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={lineChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => [`$${value}`, 'Avg Price']} />
              <Legend />
              <Line
                type="monotone"
                dataKey="avgPrice"
                stroke="#8884d8"
                strokeWidth={3}
                dot={{ r: 6 }}
                activeDot={{ r: 8 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default HierarchicalDataExplorer;