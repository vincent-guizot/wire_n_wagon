'use strict';

const { Model } = require('sequelize');
const crypto = require('node:crypto');

module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    static associate(models) {
      Order.belongsTo(models.User, { foreignKey: 'clientId', as: 'client' });
      Order.belongsTo(models.User, { foreignKey: 'courierId', as: 'courier' });
      Order.belongsTo(models.User, { foreignKey: 'supervisorId', as: 'supervisor' });
      Order.belongsTo(models.User, { foreignKey: 'managerId', as: 'manager' });
      Order.belongsTo(models.Vehicle, { foreignKey: 'vehicleId', as: 'vehicle' });
    }
  }

  Order.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      receiptNumber: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: { msg: 'Receipt number must be unique' },
        field: 'receipt_number',
      },
      clientId: {
        type: DataTypes.UUID,
        allowNull: false,
        field: 'client_id',
        references: { model: 'users', key: 'id' },
      },
      courierId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'courier_id',
        references: { model: 'users', key: 'id' },
      },
      supervisorId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'supervisor_id',
        references: { model: 'users', key: 'id' },
      },
      managerId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'manager_id',
        references: { model: 'users', key: 'id' },
      },
      vehicleId: {
        type: DataTypes.UUID,
        allowNull: true,
        field: 'vehicle_id',
        references: { model: 'vehicles', key: 'id' },
      },
      origin: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Origin cannot be empty' },
          notNull: { msg: 'Origin is required' },
        },
      },
      destination: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Destination cannot be empty' },
          notNull: { msg: 'Destination is required' },
        },
      },
      routeType: {
        type: DataTypes.ENUM('in_city', 'inter_city'),
        allowNull: false,
        field: 'route_type',
        validate: {
          isIn: {
            args: [['in_city', 'inter_city']],
            msg: "Route type must be 'in_city' or 'inter_city'",
          },
        },
      },
      itemName: {
        type: DataTypes.STRING(255),
        allowNull: false,
        field: 'item_name',
        validate: {
          notEmpty: { msg: 'Item name cannot be empty' },
          notNull: { msg: 'Item name is required' },
        },
      },
      weightKg: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'weight_kg',
        validate: {
          isInt: { msg: 'Weight must be an integer' },
          min: { args: [1], msg: 'Weight must be at least 1 kg' },
          notNull: { msg: 'Weight is required' },
        },
      },
      price: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      isPaid: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_paid',
      },
      isCourierAcc: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_courier_acc',
      },
      courierProofUrl: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: 'courier_proof_url',
      },
      isClientAcc: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_client_acc',
      },
      clientProofUrl: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: 'client_proof_url',
      },
      isSupervisorAcc: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_supervisor_acc',
      },
      isManagerFinalAcc: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        field: 'is_manager_final_acc',
      },
      status: {
        type: DataTypes.ENUM(
          'Pending',
          'Payment_Verified',
          'Vehicle_Assigned',
          'On_Delivery',
          'Waiting_Verification',
          'Verified',
          'Completed',
          'Cancelled',
        ),
        allowNull: false,
        defaultValue: 'Pending',
      },
      issueNotes: {
        type: DataTypes.TEXT,
        allowNull: true,
        field: 'issue_notes',
      },
    },
    {
      sequelize,
      modelName: 'Order',
      tableName: 'orders',
      underscored: true,
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      hooks: {
        beforeValidate: (order) => {
          if (!order.receiptNumber) {
            const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
            order.receiptNumber = `WW-1900-${suffix}`;
          }
        },
      },
    },
  );

  return Order;
};
