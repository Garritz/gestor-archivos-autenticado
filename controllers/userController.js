// controllers/userController.js - Lógica de negocio para usuarios
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

// Simulación de base de datos (en producción usarías MongoDB, PostgreSQL, etc.)
const usersDB = path.join(__dirname, '../data/users.json');

// Función auxiliar para leer usuarios
const readUsers = () => {
    try {
        if (!fs.existsSync(usersDB)) {
            fs.mkdirSync(path.dirname(usersDB), { recursive: true });
            fs.writeFileSync(usersDB, JSON.stringify([]));
        }
        const data = fs.readFileSync(usersDB, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        return [];
    }
};

// Función auxiliar para guardar usuarios
const saveUsers = (users) => {
    fs.writeFileSync(usersDB, JSON.stringify(users, null, 2));
};

// Registro de nuevo usuario
exports.register = async (req, res) => {
    try {
        const { username, email, password, fullName } = req.body;

        // Validación de campos requeridos
        if (!username || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Username, email y password son requeridos'
            });
        }

        const users = readUsers();

        // Verificar si el usuario ya existe
        const existingUser = users.find(u => u.email === email || u.username === username);
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'El usuario o email ya existe'
            });
        }

        // Hashear password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Crear nuevo usuario
        const newUser = {
            id: Date.now().toString(),
            username,
            email,
            password: hashedPassword,
            fullName: fullName || username,
            createdAt: new Date().toISOString()
        };

        users.push(newUser);
        saveUsers(users);

        // Generar JWT
        const token = jwt.sign(
            { id: newUser.id, username: newUser.username, email: newUser.email },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        // No devolver el password en la respuesta
        const { password: _, ...userWithoutPassword } = newUser;

        res.status(201).json({
            success: true,
            message: 'Usuario registrado exitosamente',
            data: {
                user: userWithoutPassword,
                token
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al registrar usuario',
            error: error.message
        });
    }
};

// Login de usuario
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validación
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email y password son requeridos'
            });
        }

        const users = readUsers();
        const user = users.find(u => u.email === email);

        // Verificar si el usuario existe
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }

        // Verificar password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: 'Credenciales inválidas'
            });
        }

        // Generar JWT
        const token = jwt.sign(
            { id: user.id, username: user.username, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );

        const { password: _, ...userWithoutPassword } = user;

        res.status(200).json({
            success: true,
            message: 'Login exitoso',
            data: {
                user: userWithoutPassword,
                token
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al hacer login',
            error: error.message
        });
    }
};

// Obtener perfil del usuario autenticado
exports.getProfile = (req, res) => {
    try {
        const users = readUsers();
        const user = users.find(u => u.id === req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        const { password: _, ...userWithoutPassword } = user;

        res.status(200).json({
            success: true,
            data: userWithoutPassword
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener perfil',
            error: error.message
        });
    }
};

// Actualizar perfil del usuario
exports.updateProfile = async (req, res) => {
    try {
        const { fullName, email } = req.body;
        const users = readUsers();
        const userIndex = users.findIndex(u => u.id === req.user.id);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        // Actualizar campos permitidos
        if (fullName) users[userIndex].fullName = fullName;
        if (email) {
            // Verificar que el email no esté en uso
            const emailExists = users.find(u => u.email === email && u.id !== req.user.id);
            if (emailExists) {
                return res.status(400).json({
                    success: false,
                    message: 'El email ya está en uso'
                });
            }
            users[userIndex].email = email;
        }

        users[userIndex].updatedAt = new Date().toISOString();
        saveUsers(users);

        const { password: _, ...userWithoutPassword } = users[userIndex];

        res.status(200).json({
            success: true,
            message: 'Perfil actualizado exitosamente',
            data: userWithoutPassword
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al actualizar perfil',
            error: error.message
        });
    }
};

// Obtener todos los usuarios (solo para demostración)
exports.getAllUsers = (req, res) => {
    try {
        const users = readUsers();
        const usersWithoutPasswords = users.map(({ password, ...user }) => user);

        res.status(200).json({
            success: true,
            count: usersWithoutPasswords.length,
            data: usersWithoutPasswords
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al obtener usuarios',
            error: error.message
        });
    }
};

// Eliminar usuario
exports.deleteUser = (req, res) => {
    try {
        const { id } = req.params;
        const users = readUsers();
        const userIndex = users.findIndex(u => u.id === id);

        if (userIndex === -1) {
            return res.status(404).json({
                success: false,
                message: 'Usuario no encontrado'
            });
        }

        // No permitir que un usuario se elimine a sí mismo
        if (id === req.user.id) {
            return res.status(400).json({
                success: false,
                message: 'No puedes eliminar tu propia cuenta'
            });
        }

        users.splice(userIndex, 1);
        saveUsers(users);

        res.status(200).json({
            success: true,
            message: 'Usuario eliminado exitosamente'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error al eliminar usuario',
            error: error.message
        });
    }
};