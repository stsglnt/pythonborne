import type { Region } from './types';
import { mc, hard, camp, boss } from './dsl';

const S = 'specialist' as const;

const ip = camp('nw-ip', 'Subnet Gargoyle', 'Networking basics: IPv4, subnets, gateways, TCP/IP commands, VPNs', ['IPv4 address structure: classes, ranges and subnet masks, default gateway', 'Basic TCP/IP commands: ip, ss, ifconfig, route, netstat, ipconfig, ping', 'Virtual Private Networks (VPNs)'], 'golem', [
  'IPv4 structure (32 bits, octets), CIDR notation and subnet masks, private ranges, loopback',
  'Default gateway and routing basics; historical address classes',
  'Diagnostic commands: ip/ifconfig/ipconfig, ping, ss/netstat, route/traceroute',
  'What a VPN does',
], [
  mc('1', 'An IPv4 address is:', ['32 bits, written as four octets like 192.168.1.10', '128 bits in hex', '64 bits', 'A domain name'], 'Each octet is 0–255.'),
  mc('2', 'How many addresses in a /24 network?', ['256 (254 usable hosts)', '24', '1024', '65,536'], '/24 = mask 255.255.255.0; the network and broadcast addresses are reserved.'),
  mc('3', 'Which is a private IPv4 range?', ['192.168.0.0/16 (also 10.0.0.0/8 and 172.16.0.0/12)', '8.8.8.0/24', '1.1.1.0/24', '200.0.0.0/8'], 'Private addresses aren\'t routed on the public internet.'),
  mc('4', 'The default gateway is:', ['The router your machine sends traffic to for destinations outside its subnet', 'Your DNS server always', 'The loopback interface', 'A firewall rule'], 'route -n or ip route shows it.'),
  mc('5', '127.0.0.1 is:', ['The loopback address: your own machine', 'The router', 'Google DNS', 'A broadcast address'], 'localhost resolves to it.'),
  mc('6', 'Check which process listens on port 8000 (Linux):', ['ss -ltnp (or netstat -ltnp)', 'ping 8000', 'ifconfig 8000', 'route 8000'], '-l listening sockets, -t TCP, -n numeric ports, -p the owning process.'),
  mc('7', 'See your IP addresses on Windows:', ['ipconfig', 'ifconfig /all on Windows', 'ip addr on Windows CMD', 'netstat -ip'], 'Linux: ip addr (or the older ifconfig).'),
  mc('8', 'A VPN provides:', ['An encrypted tunnel over a public network into a private network', 'Faster internet always', 'A new domain name', 'Free hosting'], 'IPsec, WireGuard and OpenVPN are common VPN technologies.'),
]);

const tcp = camp('nw-tcp', 'Handshake Wraith', 'Transport and security protocols: TCP/UDP, SSL/TLS/HTTPS, IPv6, NAT, DNS', ['TCP/UDP', 'SSL, TLS and HTTPS', 'IPv4 vs IPv6', 'Network Address Translation (NAT)'], 'imp', [
  'TCP (reliable, ordered, connection-oriented; 3-way handshake) vs UDP (connectionless)',
  'Common ports; DNS resolution',
  'TLS: certificates, handshake, why SSL is obsolete',
  'IPv6 addressing and NAT',
], [
  mc('1', 'TCP\'s connection setup:', ['A 3-way handshake: SYN → SYN-ACK → ACK', 'A single packet', 'A UDP broadcast', 'A TLS certificate'], 'TCP guarantees ordered, reliable delivery with retransmissions.'),
  mc('2', 'When is UDP preferred?', ['Low-latency traffic that tolerates loss: DNS queries, video calls, games', 'File downloads that must be perfect', 'Database replication only', 'Never'], 'QUIC (HTTP/3) builds reliability on top of UDP.'),
  mc('3', 'Default port for HTTPS:', ['443', '80', '22', '5432'], '80 is HTTP, 22 is SSH, 5432 is Postgres, 6379 is Redis.'),
  mc('4', 'What does DNS do?', ['Resolves domain names to IP addresses', 'Encrypts traffic', 'Assigns MAC addresses', 'Routes packets between continents'], 'dig or nslookup query DNS.'),
  mc('5', 'During a TLS handshake the server proves its identity with:', ['A certificate signed by a trusted certificate authority', 'Its IP address', 'A password', 'A cookie'], 'The two sides then agree on symmetric session keys.'),
  mc('6', '"SSL" today:', ['Is obsolete and insecure; TLS 1.2/1.3 replaced it (the name stuck)', 'Is the newest standard', 'Is the same as SSH', 'Is required for HTTP/2'], 'Disable TLS 1.0/1.1 as well.'),
  mc('7', 'IPv6 addresses are:', ['128 bits, written in hexadecimal groups (e.g. 2001:db8::1)', '32 bits', 'Domain names', '48-bit MACs'], 'IPv6 was designed to solve IPv4 address exhaustion.'),
  mc('8', 'NAT does:', ['Translates private internal addresses to a public address (why your laptop is 192.168.x.x)', 'Encrypts packets', 'Resolves names', 'Signs certificates'], 'NAT complicates inbound connections (port forwarding).'),
], 'expert');

const docker = camp('cl-docker', 'Container Golem', 'Containers: Docker basics, images vs containers, commands, compose basics', ['Containers overview', 'What is Docker: create and run a container', 'Docker Compose (basic commands)', 'Containerization vs virtualization', 'Basic Docker commands: ps, exec, run, stop', 'Difference between image and container'], 'golem', [
  'Containers vs virtual machines (shared kernel vs full OS)',
  'Image (read-only template) vs container (running instance)',
  'docker run (with -d, -p, -e, --name), ps, logs, exec, stop, rm, images, build',
  'docker compose up/down/logs',
], [
  mc('1', 'Image vs container:', ['An image is a read-only template; a container is a running (or stopped) instance of it', 'They are the same', 'A container builds images', 'Images run, containers are files'], 'Like a class and its instances.'),
  mc('2', 'Containers vs VMs:', ['Containers share the host\'s kernel and are lightweight; VMs run a full guest OS on a hypervisor', 'Containers are slower than VMs', 'VMs share the kernel', 'They are identical'], 'Containers start in milliseconds to seconds.'),
  mc('3', 'Run nginx in the background, mapping host port 8080 to container port 80:', ['docker run -d -p 8080:80 nginx', 'docker run -p 80:8080 nginx', 'docker start nginx:8080', 'docker nginx -port 8080'], 'The format is -p HOST:CONTAINER.'),
  mc('4', 'List running containers:', ['docker ps (add -a for stopped ones)', 'docker list', 'docker images', 'docker status'], 'docker images lists local images.'),
  mc('5', 'Open a shell inside a running container:', ['docker exec -it <container> sh', 'docker ssh <container>', 'docker run -it <container>', 'docker enter'], 'run creates a new container; exec enters an existing one.'),
  mc('6', 'Start all services defined in compose.yaml in the background:', ['docker compose up -d', 'docker compose start all', 'docker up', 'compose run *'], 'docker compose down stops and removes them.'),
  mc('7', 'You delete a container that had a database inside (no volume). The data:', ['Is lost: container filesystems are ephemeral, so use volumes', 'Is backed up automatically', 'Moves to the image', 'Stays on Docker Hub'], 'Named volumes outlive containers.'),
  mc('8', 'Build an image from the Dockerfile in the current folder, tagged app:', ['docker build -t app .', 'docker make app', 'docker create -f Dockerfile', 'docker compile .'], 'The . is the build context.'),
]);

const dockerfile = camp('cl-dockerfile', 'Layer Lich', 'Dockerfiles, Compose from scratch, registries and data persistence', ['Dockerfile format and instructions', 'Docker Compose (configuration from scratch)', 'Image registries', 'Data persistence'], 'imp', [
  'Dockerfile instructions: FROM, WORKDIR, COPY, RUN, ENV, EXPOSE, USER, CMD vs ENTRYPOINT',
  'Layer caching and ordering; multi-stage builds; .dockerignore',
  'Compose files: services, ports, environment, depends_on/healthchecks, volumes, networks',
  'Registries (Docker Hub, ECR, ACR, GHCR): tag and push; volumes vs bind mounts',
], [
  mc('1', 'To get good layer caching for a Python app, copy requirements and install them:', ['Before copying the source code', 'After copying the source code', 'In a separate container', 'It doesn\'t matter'], 'Code changes then don\'t invalidate the pip install layer.'),
  mc('2', 'CMD vs ENTRYPOINT:', ['ENTRYPOINT sets the executable; CMD gives default arguments that `docker run ... args` can override', 'They are identical', 'CMD runs at build time', 'ENTRYPOINT is deprecated'], '`docker run img args` replaces CMD; replacing ENTRYPOINT needs --entrypoint.'),
  mc('3', 'Which instruction runs at BUILD time?', ['RUN', 'CMD', 'ENTRYPOINT', 'EXPOSE'], 'RUN pip install ... creates a layer. CMD runs when the container starts.'),
  mc('4', 'Multi-stage builds are used to:', ['Build in a heavy stage and copy only the artifacts into a slim final image', 'Run several apps in one container', 'Deploy to many clouds', 'Speed up the network'], 'Smaller images build faster and have a smaller attack surface.'),
  mc('5', 'In compose, make the API wait until Postgres is actually ready:', ['depends_on with condition: service_healthy plus a healthcheck on db', 'depends_on alone always waits for readiness', 'sleep 10 in the Dockerfile', 'links: db'], 'Plain depends_on only waits for the container to start.'),
  mc('6', 'Named volume vs bind mount:', ['A named volume is managed by Docker (good for DB data); a bind mount maps a host folder (good for live code in dev)', 'Identical', 'Bind mounts are cloud storage', 'Volumes are read-only'], 'Both persist beyond the container.'),
  mc('7', 'Push an image to a registry:', ['docker tag app ghcr.io/me/app:1.0 && docker push ghcr.io/me/app:1.0', 'docker upload app', 'git push app', 'docker save --cloud'], 'Log in first with docker login.'),
  mc('8', 'A security best practice in Dockerfiles:', ['Run as a non-root USER and keep secrets out of the image (use .dockerignore)', 'Always run as root', 'COPY .env into the image', 'Use the latest tag everywhere'], 'Pin base image versions.'),
], S);

const aws = camp('cl-aws', 'Region Wyvern', 'AWS core services', ['Region, Availability Zone, Data Center', 'Cloud connect: aws-cli', 'EC2', 'S3', 'SQS', 'ECS', 'Secrets Manager', 'RDS', 'DynamoDB', 'ElastiCache', 'CloudFront', 'Lambda'], 'snake', [
  'Regions, availability zones, data centers; aws configure and the CLI',
  'Compute: EC2, ECS (Fargate), Lambda',
  'Storage and data: S3, RDS, DynamoDB, ElastiCache',
  'Messaging and edge: SQS, CloudFront; secrets: Secrets Manager',
], [
  mc('1', 'An AWS Region contains:', ['Multiple isolated Availability Zones (each one or more data centers)', 'One data center', 'One server', 'All of AWS'], 'Spread across AZs for high availability.'),
  mc('2', 'Configure credentials for the AWS CLI:', ['aws configure (or SSO / environment variables)', 'aws login --password', 'pip install credentials', 'Edit /etc/hosts'], 'Avoid long-lived keys; prefer roles and SSO.'),
  mc('3', 'S3 is:', ['Object storage: files ("objects") in buckets, addressed by key', 'A relational database', 'A virtual machine', 'A message queue'], 'Great for uploads, backups and static sites.'),
  mc('4', 'Decouple an API from slow background processing:', ['Send messages to SQS; workers poll and process them', 'Call workers synchronously', 'Use S3 as a queue', 'Use CloudFront'], 'Visibility timeouts and dead-letter queues handle failures.'),
  mc('5', 'Run your Dockerized FastAPI app without managing servers:', ['ECS on Fargate', 'S3', 'Route 53', 'DynamoDB'], 'EC2 means managing VMs yourself.'),
  mc('6', 'Managed PostgreSQL on AWS:', ['RDS (or Aurora)', 'DynamoDB', 'ElastiCache', 'Lambda'], 'DynamoDB is AWS\'s managed NoSQL key-value/document database.'),
  mc('7', 'AWS Lambda:', ['Serverless functions billed per invocation; watch cold starts and time limits', 'A VM you SSH into', 'A CDN', 'A container registry'], 'Triggered by HTTP (API Gateway), S3 events, SQS and more.'),
  mc('8', 'CloudFront vs ElastiCache:', ['CloudFront is a CDN for content at the edge; ElastiCache is managed Redis/Memcached', 'Both are databases', 'Both are queues', 'They are the same'], 'A CDN caches content near users; ElastiCache keeps hot data in memory next to your app.'),
], S);

const azure = camp('cl-azure', 'Azure Djinn', 'Azure core services (and their AWS equivalents)', ['Azure: Region, Availability Zone, Data Center', 'Cloud connect: az', 'Virtual Machines', 'Blob Storage', 'Service Bus', 'K8S service', 'Key Vault', 'SQL Database', 'CosmosDB', 'Cache for Redis', 'Content Delivery Network', 'Azure Functions'], 'imp', [
  'Regions/availability zones and the az CLI',
  'Mapping to AWS: VMs↔EC2, Blob Storage↔S3, Service Bus↔SQS/SNS, AKS↔EKS, Key Vault↔Secrets Manager, Functions↔Lambda',
  'Azure SQL Database, Cosmos DB, Azure Managed Redis, Azure CDN / Front Door',
], [
  mc('1', 'Log in with the Azure CLI:', ['az login', 'azure connect', 'aws login --azure', 'az ssh'], 'az account set chooses the subscription.'),
  mc('2', 'The Azure equivalent of S3:', ['Blob Storage', 'Key Vault', 'Cosmos DB', 'Service Bus'], 'Containers hold blobs (Azure\'s word for objects).'),
  mc('3', 'Azure Service Bus offers:', ['Managed message queues and publish/subscribe topics', 'Virtual machines', 'A CDN', 'A SQL engine'], 'It roughly maps to AWS SQS plus SNS.'),
  mc('4', 'Managed Kubernetes on Azure:', ['AKS (Azure Kubernetes Service)', 'ACR', 'App Insights', 'Blob Storage'], 'ACR is the container registry.'),
  mc('5', 'Store secrets, keys and certificates on Azure:', ['Key Vault', 'Blob Storage public container', 'Environment variables in the repo', 'Cosmos DB'], 'Use managed identities so apps don\'t need stored credentials.'),
  mc('6', 'Cosmos DB is:', ['A globally distributed multi-model NoSQL database', 'A relational SQL server', 'A cache', 'A CDN'], 'It offers several APIs (NoSQL, MongoDB, Cassandra, Gremlin…).'),
  mc('7', 'Azure Functions is the counterpart of:', ['AWS Lambda', 'AWS RDS', 'AWS S3', 'AWS VPC'], 'Event-driven, serverless functions.'),
  mc('8', 'Managed Redis on Azure:', ['Azure Managed Redis', 'Azure SQL Database', 'Azure Files', 'Azure DNS'], 'It replaces the retiring Azure Cache for Redis; the AWS counterpart is ElastiCache.'),
], S);

const sec = camp('sc-basics', 'Least-Privilege Knight', 'Security principles: CIA, least privilege, attack surface, social engineering, AAA', ['Basic security principles: confidentiality, integrity, availability', 'Principle of least privilege', 'Understanding attack surface', 'Understanding social engineering', 'Authentication, authorization and accounting'], 'golem', [
  'The CIA triad with examples of attacks on each',
  'Least privilege and defense in depth',
  'Attack surface and how to reduce it',
  'Social engineering (phishing, pretexting) and AAA (authentication, authorization, accounting)',
], [
  mc('1', 'The CIA triad:', ['Confidentiality, Integrity, Availability', 'Control, Inspection, Audit', 'Cipher, Identity, Access', 'Cloud, Infrastructure, Apps'], 'A data leak breaks confidentiality, tampering breaks integrity, DDoS breaks availability.'),
  mc('2', 'Principle of least privilege:', ['Grant only the minimum permissions needed, for the shortest time', 'Give admins everything to save time', 'Everyone shares one account', 'Disable logging'], 'Your API\'s DB user shouldn\'t be able to DROP tables.'),
  mc('3', 'Attack surface:', ['All the points where an attacker could try to enter or extract data', 'The UI layout', 'The number of developers', 'Your server\'s disk size'], 'Reduce it: close ports, remove unused endpoints, disable debug tools.'),
  mc('4', 'A fake "IT support" email asking for your password is:', ['Social engineering (phishing)', 'A DDoS', 'SQL injection', 'A TLS error'], 'Security training and MFA reduce the risk.'),
  mc('5', 'AAA stands for:', ['Authentication, Authorization, Accounting', 'Access, Audit, Alert', 'API, App, Admin', 'Application, Authorization, Availability'], 'Who are you, what may you do, what did you do (logs).'),
  mc('6', 'Defense in depth means:', ['Several independent layers of security, so one failure isn\'t fatal', 'One very strong firewall', 'Hiding the source code', 'Very long passwords'], 'For example: WAF + auth + input validation + least-privilege DB user + encryption.'),
  mc('7', 'A DDoS attack mainly targets:', ['Availability', 'Confidentiality', 'Integrity', 'Accounting'], 'Mitigated with CDNs, rate limiting and autoscaling.'),
  mc('8', 'Audit logs mainly serve:', ['Accounting: recording who did what and when', 'Authentication', 'Encryption', 'Caching'], 'Protect logs from tampering, and keep secrets out of them.'),
]);

const owasp = camp('sc-owasp', 'OWASP Hydra', 'Applied security: PKI, network attacks, OWASP Top 10, OIDC/OAuth, XSS, CSRF, VPN encryption', ['Public key infrastructure, certificates, digital signature, SSL', 'Common network attack methods', 'OWASP Top 10: key threats overview', 'OpenID Connect / OAuth understanding', 'Encrypting with VPN technology', 'XSS prevention', 'Cross site request forgery'], 'snake', [
  'PKI: certificate authorities, certificates, digital signatures (sign with private key, verify with public key)',
  'Network attacks: MITM, spoofing, DDoS, sniffing',
  'OWASP Top 10 highlights: broken access control, injection, cryptographic failures, SSRF…',
  'XSS and CSRF prevention; password storage; OAuth/OIDC roles',
], [
  mc('1', 'Browsers trust a site\'s certificate because:', ['It chains up to a root certificate authority in the browser/OS trust store', 'The site says so', 'It has a padlock icon image', 'It uses HTTP/2'], 'That\'s PKI: a chain of signatures.'),
  mc('2', 'A digital signature is created with:', ['The signer\'s private key, and verified with their public key', 'The public key, verified with the private key', 'A shared password', 'A hash only, no keys'], 'It proves integrity and origin.'),
  mc('3', 'OWASP Top 10 (2021 and 2025) #1:', ['Broken Access Control', 'Cross-Site Scripting', 'Buffer overflow', 'Weak passwords'], 'For example, changing /orders/41 to /orders/42 shows someone else\'s order (IDOR).'),
  mc('4', 'Prevent SQL injection:', ['Parameterized queries / an ORM; never concatenate user input into SQL', 'Escape quotes manually', 'Hide the error messages', 'Use POST instead of GET'], 'Injection in general covers SQL, OS commands and LDAP.'),
  mc('5', 'Cross-site scripting (XSS) is prevented mainly by:', ['Escaping/encoding output, sanitizing HTML, and a Content Security Policy', 'Using HTTPS only', 'Hashing passwords', 'Rate limiting'], 'Angular escapes bindings by default. Avoid bypassSecurityTrustHtml.'),
  mc('6', 'CSRF exploits:', ['A browser automatically sending a victim\'s cookies with a forged cross-site request', 'Weak passwords', 'Open ports', 'Missing indexes'], 'Defend with SameSite cookies, CSRF tokens and checking Origin.'),
  mc('7', 'A man-in-the-middle attack on public Wi-Fi is mitigated by:', ['TLS with proper certificate validation (and HSTS), or a VPN', 'Longer URLs', 'Disabling JavaScript', 'A private browser window'], 'Never disable certificate verification (verify=False).'),
  mc('8', 'Store user passwords with:', ['A slow salted hash: argon2 or bcrypt', 'AES encryption with the key in code', 'SHA-1', 'base64'], 'Fast hashes (MD5, SHA-256) are cheap to brute-force.'),
], S);

export const sky: Region = {
  id: 'sky',
  name: 'The Cloudreach Ruins',
  subtitle: 'Networking, Cloud & Security',
  stat: 'Ops',
  theme: 11, style: 'castle', scene: 'cloudreach',
  subject: 'networking, Docker, cloud (AWS/Azure) and security',
  tagline: 'Ruins drift above a storm that never ends. Packets fall like rain. Only the hardened survive.',
  quests: [ip, tcp, docker, dockerfile, aws, azure, sec, owasp],
  forges: [],
  bosses: [boss('sk-boss', 'Nimbrax', 'Wyrm of the Packet Storm, Keeper of Uptime', 'wyrm-dark',
    'An ancient dragon who has seen every outage. It breathes packets and demands five nines.',
    ['nw-ip', 'nw-tcp', 'cl-docker', 'cl-dockerfile', 'cl-aws', 'cl-azure', 'sc-basics', 'sc-owasp'], [
      hard('1', 'Your container runs uvicorn on 0.0.0.0:8000. Which run command lets you open http://localhost:3000?', ['docker run -p 3000:8000 app', 'docker run -p 8000:3000 app', 'docker run -p 3000 app', 'docker run --port 8000 app'], 'HOST:CONTAINER.'),
      hard('2', 'The app inside a container listens on 127.0.0.1:8000 and you can\'t reach it even with -p 8000:8000. Why?', ['127.0.0.1 inside the container is the container\'s own loopback; bind to 0.0.0.0', 'Docker blocks port 8000', 'You need HTTPS', 'The image is too big'], 'A classic container networking gotcha.'),
      hard('3', 'Changing one line of app code makes `pip install` rerun on every build. Fix?', ['COPY requirements.txt and RUN pip install before COPY . .', 'Use the latest tag', 'Add more RUN lines', 'Disable the cache'], 'Order layers from least to most frequently changing.'),
      hard('4', 'Visiting /api/orders/1043 while logged in as another user shows their order. OWASP category?', ['Broken Access Control (IDOR)', 'Cryptographic Failures', 'XSS', 'Security Misconfiguration'], 'Always check ownership on the server.'),
      hard('5', 'A comment field renders <script>…</script> from user input for every visitor. What attack, and the main fix?', ['Stored XSS; escape output / sanitize HTML and add a CSP', 'CSRF; add a token', 'SQL injection; use an ORM', 'DDoS; add caching'], 'Never render untrusted HTML unescaped.'),
      hard('6', 'Uploads should be stored durably and served fast worldwide on AWS:', ['S3 for storage + CloudFront CDN in front', 'EC2 local disk', 'ElastiCache', 'SQS'], 'Use signed URLs for private files.'),
      hard('7', '10.0.5.20/16 and 10.0.200.7/16: same subnet?', ['Yes, both are in 10.0.0.0/16', 'No', 'Only with NAT', 'Can\'t tell'], '/16 compares the first two octets: 10.0 = 10.0.'),
      hard('8', 'A service needs to read one S3 bucket. Which IAM approach follows least privilege?', ['A role with s3:GetObject on that bucket only', 'AdministratorAccess', 'Root account keys in env vars', 's3:* on all buckets'], 'Scope both the actions and the resources.'),
    ])],
};
