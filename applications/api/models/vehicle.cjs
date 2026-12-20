'use strict';

const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Vehicle extends Model {
    static associate(models) {
      Vehicle.hasMany(models.Order, { foreignKey: 'vehicleId', as: 'orders' });
    }
  }

  Vehicle.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Vehicle name cannot be empty' },
          notNull: { msg: 'Vehicle name is required' },
        },
      },
      type: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Vehicle type cannot be empty' },
          notNull: { msg: 'Vehicle type is required' },
        },
      },
      capacityKg: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'capacity_kg',
        validate: {
          isInt: { msg: 'Capacity must be an integer' },
          min: { args: [1], msg: 'Capacity must be at least 1 kg' },
          notNull: { msg: 'Capacity is required' },
        },
      },
      costPerKm: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'cost_per_km',
        validate: {
          isInt: { msg: 'Cost per km must be an integer' },
          min: { args: [1], msg: 'Cost per km must be at least 1' },
          notNull: { msg: 'Cost per km is required' },
        },
      },
      isAvailable: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        field: 'is_available',
      },
    },
    {
      sequelize,
      modelName: 'Vehicle',
      tableName: 'vehicles',
      underscored: true,
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
    },
  );

  return Vehicle;
};
