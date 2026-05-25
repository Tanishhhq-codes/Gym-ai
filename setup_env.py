import subprocess
import os

envs = ["production", "preview", "development"]

vars_dict = {
    "NEXT_PUBLIC_SUPABASE_URL": "https://avboceuzqnughgvrrxef.supabase.co",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF2Ym9jZXV6cW51Z2hndnJyeGVmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyMjIxNDIsImV4cCI6MjA5Mzc5ODE0Mn0.H8zQNr9Cnzp0BOwaWrn8oOA-ZKUmLdGEVAiRh2EdO-k",
    "GEMINI_API_KEY": "AIzaSyA-C48O2fH5FPJk1B8inNNcQiYSF0c5X0k"
}

cwd = os.path.join("c:\\", "Users", "Tanishq", "Downloads", "gym_v3_structured", "gym_v3", "web-app")

print(f"Setting up environment variables in {cwd}...")

for name, value in vars_dict.items():
    for env in envs:
        print(f"Adding {name} to {env}...")
        # Run vercel env add name env --value value --yes
        cmd = ["npx", "vercel", "env", "add", name, env, "--value", value, "--yes"]
        try:
            res = subprocess.run(cmd, cwd=cwd, shell=True, capture_output=True, text=True)
            if res.returncode == 0:
                print(f"SUCCESS: Added {name} to {env}.")
            else:
                # If it already exists, vercel command might fail. We check if it is already present
                print(f"INFO: {name} in {env} returned: {res.stdout.strip()} {res.stderr.strip()}")
        except Exception as e:
            print(f"FAILED to run for {name} {env}: {e}")

print("Environment setup script completed.")
