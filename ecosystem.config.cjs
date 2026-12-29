module.exports = {
  apps: [
    {
      name: 'huistuinvergelijk',
      script: 'dist-server/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
