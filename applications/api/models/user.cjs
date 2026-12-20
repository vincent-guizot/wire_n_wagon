'use strict';

const { Model } = require('sequelize');
const bcrypt = require('bcryptjs');

const hashIfNeeded = (password) => {
  if (!password || /^\$2[aby]\$/.test(password)) return password;
  return bcrypt.hashSync(password, 10);
};

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.Order, { foreignKey: 'clientId', as: 'clientOrders' });
      User.hasMany(models.Order, { foreignKey: 'courierId', as: 'courierOrders' });
      User.hasMany(models.Order, { foreignKey: 'supervisorId', as: 'supervisorOrders' });
      User.hasMany(models.Order, { foreignKey: 'managerId', as: 'managerOrders' });
    }
  }

  User.init(
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      username: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: { msg: 'Username already in use' },
        validate: {
          notEmpty: { msg: 'Username cannot be empty' },
          notNull: { msg: 'Username is required' },
        },
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: { msg: 'Email already in use' },
        validate: {
          isEmail: { msg: 'Invalid email format' },
          notEmpty: { msg: 'Email cannot be empty' },
          notNull: { msg: 'Email is required' },
        },
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Password cannot be empty' },
          notNull: { msg: 'Password is required' },
          len: { args: [3, 100], msg: 'Password must be between 3 and 100 characters' },
        },
      },
      role: {
        type: DataTypes.ENUM('client', 'courier', 'admin', 'supervisor', 'manager', 'owner'),
        allowNull: false,
        defaultValue: 'client',
        validate: {
          isIn: {
            args: [['client', 'courier', 'admin', 'supervisor', 'manager', 'owner']],
            msg: 'Role must be one of: client, courier, admin, supervisor, manager, owner',
          },
        },
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'users',
      underscored: true,
      timestamps: true,
      createdAt: 'createdAt',
      updatedAt: 'updatedAt',
      hooks: {
        beforeCreate: (user) => {
          user.email = user.email.toLowerCase().trim();
          user.password = hashIfNeeded(user.password);
        },
        beforeUpdate: (user) => {
          if (user.changed('email')) user.email = user.email.toLowerCase().trim();
          if (user.changed('password')) user.password = hashIfNeeded(user.password);
        },
      },
    },
  );

  return User;
};
