# EC2 Setup Instructions for React App Deployment

This guide will help you configure your EC2 instance to receive deployments from GitHub Actions.

## Prerequisites

- An AWS EC2 instance (Ubuntu 20.04 or later recommended)
- SSH access to your EC2 instance
- A domain name (optional, but recommended)

## Step 1: Launch and Configure EC2 Instance

### 1.1 Security Group Settings

Ensure your EC2 security group allows:
- **Port 22** (SSH) - from your IP
- **Port 80** (HTTP) - from anywhere (0.0.0.0/0)
- **Port 443** (HTTPS) - from anywhere (0.0.0.0/0) - optional, for SSL

### 1.2 Connect to Your EC2 Instance

```bash
ssh -i your-key.pem ubuntu@your-ec2-public-ip
```

## Step 2: Install Required Software on EC2

### 2.1 Update System Packages

```bash
sudo apt update
sudo apt upgrade -y
```

### 2.2 Install Nginx

```bash
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 2.3 Install Node.js (for building, if needed)

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

## Step 3: Configure Nginx

### 3.1 Create App Directory

```bash
sudo mkdir -p /var/www/react-app
sudo chown -R ubuntu:ubuntu /var/www/react-app
```

### 3.2 Create Nginx Configuration

```bash
sudo nano /etc/nginx/sites-available/react-app
```

Add the following configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;  # Replace with your domain or EC2 public IP

    root /var/www/react-app;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Caching for static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

### 3.3 Enable the Site

```bash
sudo ln -s /etc/nginx/sites-available/react-app /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## Step 4: Setup SSH Key for GitHub Actions

### 4.1 Create Deployment User (Optional but Recommended)

```bash
# Using existing ubuntu user is fine, or create a new user:
sudo adduser deploy
sudo usermod -aG sudo deploy
```

### 4.2 Generate SSH Key Pair

On your **local machine**, generate a new SSH key pair:

```bash
ssh-keygen -t rsa -b 4096 -C "github-actions" -f ~/.ssh/github-actions-key
```

This creates:
- Private key: `~/.ssh/github-actions-key`
- Public key: `~/.ssh/github-actions-key.pub`

### 4.3 Add Public Key to EC2

Copy the public key content:

```bash
cat ~/.ssh/github-actions-key.pub
```

On your **EC2 instance**:

```bash
# Login as ubuntu (or your deployment user)
mkdir -p ~/.ssh
chmod 700 ~/.ssh
nano ~/.ssh/authorized_keys
```

Paste the public key content and save. Then:

```bash
chmod 600 ~/.ssh/authorized_keys
```

### 4.4 Test SSH Connection

From your local machine:

```bash
ssh -i ~/.ssh/github-actions-key ubuntu@your-ec2-public-ip
```

## Step 5: Configure GitHub Repository Secrets

Go to your GitHub repository → Settings → Secrets and variables → Actions

Add the following secrets:

### 5.1 EC2_SSH_KEY

```bash
cat ~/.ssh/github-actions-key
```

Copy the **entire private key** content (including `-----BEGIN/END-----` lines) and paste it as the secret value.

### 5.2 EC2_HOST

Your EC2 public IP address or domain name, for example:
```
3.15.123.456
```

### 5.3 EC2_USER

The username for SSH connection:
```
ubuntu
```
(or `deploy` if you created a custom user)

## Step 6: Setup Sudo Permissions for Nginx Restart

The deployment needs to restart Nginx without password. Edit sudoers file:

```bash
sudo visudo
```

Add this line at the end (replace `ubuntu` with your user if different):

```
ubuntu ALL=(ALL) NOPASSWD: /bin/systemctl restart nginx
```

Save and exit.

## Step 7: Test the Deployment

### 7.1 Push to GitHub

Commit and push your code to the main branch:

```bash
git add .
git commit -m "Initial commit with deployment setup"
git push origin main
```

### 7.2 Monitor GitHub Actions

- Go to your repository on GitHub
- Click on "Actions" tab
- Watch the deployment workflow run

### 7.3 Access Your App

Open your browser and navigate to:
```
http://your-ec2-public-ip
```

You should see your React app running!

## Troubleshooting

### Check Nginx Status

```bash
sudo systemctl status nginx
```

### Check Nginx Error Logs

```bash
sudo tail -f /var/log/nginx/error.log
```

### Check App Directory Permissions

```bash
ls -la /var/www/react-app
```

### Test Nginx Configuration

```bash
sudo nginx -t
```

### Manual Deployment Test

On your local machine:

```bash
npm run build
rsync -avz --delete ./build/ ubuntu@your-ec2-ip:/var/www/react-app/
```

## Optional: Setup SSL with Let's Encrypt

### Install Certbot

```bash
sudo apt install certbot python3-certbot-nginx -y
```

### Obtain SSL Certificate

```bash
sudo certbot --nginx -d your-domain.com
```

Follow the prompts to complete the setup.

## Security Best Practices

1. **Restrict SSH Access**: Only allow SSH from specific IPs in security group
2. **Use IAM Roles**: Consider using IAM roles instead of SSH keys
3. **Enable Firewall**: Configure UFW for additional security
   ```bash
   sudo ufw allow OpenSSH
   sudo ufw allow 'Nginx Full'
   sudo ufw enable
   ```
4. **Regular Updates**: Keep your system and packages updated
5. **Monitor Logs**: Regularly check application and Nginx logs

## Summary

Your setup is complete! Every time you push to the main branch, GitHub Actions will:

1. Build your React app
2. SSH into your EC2 instance
3. Copy the build files to `/var/www/react-app`
4. Restart Nginx to serve the new version

Your app will be automatically deployed and available at your EC2 public IP or domain!
