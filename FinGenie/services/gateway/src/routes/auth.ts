import { Router, Request, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';
import axios from 'axios';

const router = Router();

const generateTokens = (userId: string, email: string) => {
  const accessToken = jwt.sign(
    { userId, email },
    process.env.JWT_SECRET!,
    { expiresIn: '15m' }
  );
  const refreshToken = jwt.sign(
    { userId, email },
    process.env.JWT_REFRESH_SECRET!,
    { expiresIn: '7d' }
  );
  return { accessToken, refreshToken };
};

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name, phone } = req.body;

    if (!email || !password || !name) {
      res.status(400).json({ error: 'Email, password and name are required' });
      return;
    }

    try {
      const existingUserResponse = await axios.get(`http://localhost:8002/users/by-email/${email}`);
      if (existingUserResponse.data) {
        res.status(409).json({ error: 'User already exists' });
        return;
      }
    } catch (e: any) {
      // 404 is expected if user doesn't exist
      if (e.response && e.response.status !== 404) {
         console.error('Error checking existing user:', e.message);
         res.status(500).json({ error: 'Internal server error while checking user' });
         return;
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const userId = `user_${Date.now()}`;

    // Create user in expense service PostgreSQL
    try {
      const response = await axios.post('http://localhost:8002/users/', {
        id: userId, email, name, phone: phone || null, password_hash: hashedPassword
      });
      console.log('✅ User created in expense DB:', response.data);
    } catch (e: any) {
      console.error('❌ Failed to create user in expense service:', e.response?.data || e.message);
      res.status(500).json({ error: 'Failed to create user in database' });
      return;
    }

    const tokens = generateTokens(userId, email);

    res.status(201).json({
      message: 'User registered successfully',
      user: { id: userId, email, name, phone },
      ...tokens
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    let user;
    try {
      const response = await axios.get(`http://localhost:8002/users/by-email/${email}`);
      user = response.data;
    } catch (e: any) {
      if (e.response && e.response.status === 404) {
        res.status(401).json({ error: 'Invalid credentials' });
        return;
      }
      console.error('Error fetching user for login:', e.message);
      res.status(500).json({ error: 'Internal server error while logging in' });
      return;
    }

    if (!user || (!user.password_hash && typeof user.password_hash !== 'string')) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const tokens = generateTokens(user.id, user.email);

    res.json({
      message: 'Login successful',
      user: { id: user.id, email: user.email, name: user.name, phone: user.phone },
      ...tokens
    });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/refresh', (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      res.status(400).json({ error: 'Refresh token required' });
      return;
    }
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET as string) as { userId: string; email: string };
    const tokens = generateTokens(decoded.userId, decoded.email);
    res.json(tokens);
  } catch (error) {
    console.error('Refresh token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

export default router;